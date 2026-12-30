# My Money — Enhancement Backlog

**Purpose:** Preserve optional improvements without expanding active scope or preventing an otherwise complete feature from being marked Completed.

Items are proposals, not commitments. They become active only when explicitly prioritised and selected by the user. Defects, missing agreed requirements, financial inaccuracies and data-safety issues belong in active scope/blocker tracking, not here.

## Current scope correction — 30 December 2026

The user has confirmed the legacy-to-Next data migration is complete. The previous “Active safety work — FM-01K one-go migration closeout” section is retired; import UI integration, journal recovery, terminal-fence engineering, migration cutover and further migration tooling are not active backlog items. Do not revive them absent a specific user-reported discrepancy or explicit request.

Granular local/server conflict-resolution proposals #344 and #345 are not selected for implementation and are being closed as not planned. Next OAuth/Google Drive backup expansion, additional Worker/D1 backend work and PWA/offline expansion are not approved active initiatives. Keep existing functionality intact; this does not authorize infrastructure or runtime changes.

FM-01J Data Health/Audit/Settings remains deferred. Personal Lending remains frozen. Other entries below remain optional proposals only and must not be treated as commitments or scheduled work without user selection.

## Backlog disposition — 30 December 2026

This section is the current status authority for the older dated entries retained below. Those entries are preserved as project history; their old labels such as Proposed, Prioritised, In progress or Deferred do not independently authorise work.

### Not selected — no implementation planned

The following optional ideas are not required for the accepted product and are retired from the active queue:
- EN-P1A-01, EN-P1A-02, EN-P1A-03: additional reconciliation assistance, bank-statement import and automated matching.
- EN-P1B-01, EN-P1B-02: duplicate-warning explanation/tuning and bulk duplicate review.
- EN-P1C-02: optional audit CSV presentation polish.
- EN-P6-01: additional monthly financial-insight summary.
- EN-UX-01: further Recent Activity row redesign; revisit only if a current device-specific defect is reported.
- EN-FM-UX-05: separate global appearance enhancement; existing theme controls and accepted module appearance are the baseline.
- EN-DASH-03 through EN-DASH-06: old Dashboard dependency, asset-strip, navigation and trend proposals are superseded by the accepted Dashboard and current cross-module work.
- EN-FM01F-REC-01 and EN-FM01E-INS-01: recurring recognition and merchant/category suggestions.

Do not recreate these as issues, PRs, roadmap milestones or tests unless the user explicitly selects one or a concrete defect demonstrates it is required.

### Frozen or separately deferred

- EN-P4-01 and EN-FM-UX-03: Personal Lending principal editing and redesign remain frozen with the Personal Lending module.
- EN-FM-AI-01 and `docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md`: the conversational assistant remains a distant optional idea, not an approved active initiative. No assistant build, external AI, API spend or financial-data access is authorised.
- FM-01J Data Health/Audit/Settings remains deferred.
- Advanced loan amortisation / lender schedule work remains on hold until dependable lender-provided principal and interest data is available.
- Optional Google Drive/OAuth backup expansion, further Worker/D1 infrastructure work, PWA/offline expansion and new sync/conflict redesign remain unapproved.

### Completed or superseded by accepted delivery

- EN-FM-UX-01, EN-FM-UX-02 and EN-FM-UX-04: the product-wide modernisation direction, Dashboard-led experience work and shared design-system foundation have served their purpose; the accepted modules are not an invitation to restart broad redesign.
- EN-DASH-01 and EN-DASH-02: delivered in the Dashboard implementation history.
- EN-FM01E-ACT-01, EN-FM01E-TXN-02 through EN-FM01E-TXN-05, EN-FM01E-ACT-05 through EN-FM01E-ACT-07, EN-FM01F-GOALS-01 and EN-FM01F-BUDGETS-01: delivered and subsequently included in accepted module scope; historical checkpoint wording below is not an outstanding work list.
- EN-SYNC-01: its implementation history is recorded below; the current sync implementation is the baseline. Do not continue granular conflict-resolution work or refactor it absent a confirmed defect or data-safety issue.

The compact current roadmap is maintenance-first: fix confirmed defects, financial inaccuracies, data-safety problems and missing already-agreed requirements. Optional polish is considered only when the user explicitly selects it. Historical entries remain for traceability, not as an implicit development queue.

## Initial backlog

| ID | Related feature | Enhancement idea | Rationale / expected value | Priority | Status |
|---|---|---|---|---|---|
| EN-P1A-01 | P1A Account reconciliation | Identify likely missing transactions in the reconciliation date range | Helps explain statement/app differences without silently changing records. | P1 | Proposed |
| EN-P1A-02 | P1A Account reconciliation | Import bank statements (for example CSV) for review and matching | Reduces manual comparison; requires careful parsing and user-confirmed imports. | P2 | Proposed |
| EN-P1A-03 | P1A Account reconciliation | Assisted/automated transaction matching | Speeds repeat reconciliations while remaining reviewable and non-destructive. | P2 | Proposed |
| EN-P1B-01 | P1B Duplicate detection | Explain why two records were flagged and tune confidence | Makes warnings understandable and reduces false-positive fatigue. | P2 | Proposed |
| EN-P1B-02 | P1B Duplicate detection | Bulk review of duplicate candidates | Could help review larger historical sets; no automatic deletion. | P3 | Proposed |
| EN-P1C-01 | P1C Audit trail | Exportable audit history as a compact, human-readable CSV with record context and changed fields only; include all retained events and group linked lending repayment/interest details. | Helps review or document important corrections without exposing raw snapshots or internal IDs. Implemented and merged via PR #94 (merge commit `1c389980b9dae9ef638f40c4a48daebdc3567911`). Compact, human-readable CSV includes all retained events, record context and changed fields only; internal IDs/raw snapshots are excluded. | P3 | Implemented |
| EN-P1C-02 | P1C Audit trail | Polish CSV presentation: refine column order and labels, date/time and currency formatting, empty-value handling, and readability when opened in spreadsheet apps. Preserve all retained events and meaningful before/after values; do not expose internal IDs or raw snapshots. | Improves scanability and makes exported changes easier to understand; optional presentation work only, not a blocker for the audit trail core scope. | P3 | Proposed |
| EN-DH-01 | Data Health | Let users mark an individual health-check finding as expected or dismiss it, keep the decision in a Reviewed checks section, and allow it to be shown again. Store a stable finding reference and a small review snapshot; never alter the underlying financial record. Implemented and merged via PR #95 (merge commit `6c2771950ed36abac6f61394ef85788d8eeb1b5f`). | Reduces repeated false-positive noise while keeping review decisions visible, reversible and separate from financial data. | P2 | Implemented |
| EN-P5-01 | P5 Recurring payment lifecycle | Make recurring payment status easier to scan with distinct paid, due/overdue and remaining visual treatments, and improve mobile text/amount readability without changing payment calculations or lifecycle behaviour. | Helps identify payment state and outstanding amounts quickly, especially on iPhone. Implemented via PR #122 (merge commit `a0480bf9ad8c58696323511b07d5480d92582633`); user confirmed production behaviour working on 22 December 2026. | P2 | Implemented |
| EN-P6-01 | Phase 6 Financial intelligence | Add a concise monthly insight summary that explains free surplus movement, savings rate, largest expense category and month-over-month changes, with clear insufficient-data handling. | Turns existing totals into an understandable monthly review; investment contributions remain separate from expenses and gains. Inspired by the concept in closed PR #44; rebuild against current calculations rather than reuse its old branch. | P2 | Proposed |
| EN-P2-01 | P2 Proper Cash Wallet | During individual historical Cash linking, let the user choose **Link only** (preserve current wallet balance) or **Link and include** (explicitly include the historical event in the current wallet balance). Default to Link only; preview the balance effect; audit the selected treatment for transactions, lending repayments and linked interest income. | Prevents accidental changes to today's cash position while allowing intentional inclusion of historical activity. | P2 | Implemented and production-verified 17 Dec 2026 — PR #99 merged (merge commit `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`). Compact choices, Link only default, balance preview and audited treatment validated in staging and production. |
| EN-UX-01 | Dashboard / Recent Activity | Improve mobile Recent Activity rows so transaction descriptions remain readable and Details/Edit/Delete actions wrap below without squeezing amounts or causing horizontal overflow. | Addresses the iPhone layout issue targeted by closed PR #71. Verify current iPhone Safari and Home Screen behaviour before implementation; reuse the current transaction markup and shared modal conventions. | P2 | Proposed |

| EN-P4-01 | P4 Personal Lending / FM-01 Next Lending | Add safe editing of the original principal lent on an existing loan, with cumulative-repayment validation, revised outstanding-principal and Account/Cash/Lending Pool impact preview, preserved actual receipts, controlled derived-interest recalculation and atomic audit/ledger updates. | Corrects an original loan amount without deleting/recreating the loan or corrupting repayment history. This is a new improvement; legacy `main` currently edits borrower details/rate/notes but not principal. Detailed design: `FM-01_PERSONAL_LENDING_DESIGN.md`. | P1 | Prioritised (design only; implementation not authorised) |

| EN-FM-AI-01 | Future My Money conversational assistant (zero-cost first) | After My Money Next technical-foundation and migration-readiness gates, add an in-app assistant for documented help, navigation, read-only financial search and deterministic analysis, followed by draft/review/explicit-confirmation operations. Must remain useful without a paid AI API; new features integrate through explicit, documented capability registration. | Approved future direction, but implementation is deliberately deferred while the data model, migration, backend boundaries and feature parity are still evolving. See docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md and DEC-047. Revisit only after the readiness evidence is complete and the user separately authorises work. No assistant code, API spend, production integration or data access is authorised now. | P3 | Deferred |


| EN-FM-UX-01 | FM-01 Product-wide Experience Modernisation | Research leading finance/fintech apps, define a shared premium design system, prototype the Dashboard and modernise module journeys while preserving financial behaviour and feature parity. | The migration's primary purpose is product and UX modernisation, not merely framework replacement or legacy UI recreation. Follow DEC-058 and docs/MY_MONEY_EXPERIENCE_MODERNISATION.md. Competitive research and the Dashboard blueprint are documented in docs/DASHBOARD_UX_BLUEPRINT.md. | P1 | In progress (research/blueprint complete; design-system specification and prototypes pending) |
| EN-FM-UX-02 | Dashboard / Home | Produce and validate mobile-first Dashboard wireframes and high-fidelity responsive prototypes for the financial-position hero, money flow, attention centre, goals/budgets and recent activity. Confirm every displayed metric has a reliable data source and drill-down. | Turns the approved DEC-058 direction into a testable visual design before implementation. Use synthetic data, accessibility review and iPhone/desktop scenarios. Blueprint: docs/DASHBOARD_UX_BLUEPRINT.md. | P1 | Prioritised (prototype next; implementation requires separate scope and staging acceptance) |
| EN-FM-UX-03 | Personal Lending / Lending Pool | Redesign the overview, borrower discovery/detail and Pool movement experience using progressive disclosure and contextual repayment/funding actions, while preserving all interest, repayment, Cash and Pool safeguards. | Current PR #175 is an initial functional workspace, not final visual design or full parity. Begin the redesign only after PR #175 user acceptance and the outstanding core parity gaps are addressed/classified. Blueprint: docs/DASHBOARD_UX_BLUEPRINT.md. | P2 | Deferred (depends on PR #175 staging acceptance and core parity completion) |

## Backlog rules

- Record related feature, user value, priority and status for each item.
- Use statuses: Proposed, Prioritised, In progress, Implemented, Deferred or Rejected.
- Link implemented items to their PR and update the Feature Register.
- Do not silently move an item into core scope. If needed for correctness or acceptance, revise scope explicitly before implementation.
- Revisit priorities at phase reviews or when the user asks; low-priority ideas do not interrupt roadmap order.
- Keep old decisions traceable by marking items Deferred or Rejected with a brief reason rather than silently removing them.


## Intake and lifecycle control

When a new improvement is suggested or discovered:
1. First classify it as a defect/data-safety blocker, missing agreed core requirement, optional enhancement, or approved roadmap change. Do not hide defects in this backlog.
2. For an optional enhancement, assign a unique stable ID and record the related feature, expected user value, priority, status and dependencies/risks. Add the relevant PR/decision reference as it progresses.
3. If several ideas are bundled, split them into independently reviewable items when they can be delivered separately.
4. Before starting an item, check current `main`, open PRs and dependencies; change status to Prioritised/In progress only when work is actually selected.
5. After merge, mark Implemented and record PR/merge evidence. If deferred or rejected, retain the item and state why; do not silently erase it.
6. Review the backlog at each phase exit and when the user asks for roadmap planning. Reassess priority and stale dependencies, but do not automatically promote items or expand active scope.

The [Decision Log](DECISION_LOG.md) records material decisions to accept, defer, reject or reprioritise proposals. The Feature Register records whether agreed core scope is complete; this backlog records optional work that remains.


## Architecture decision reference — 24 December 2026

DEC-048 approves the canonical-source-record and deterministic-derived-projection architecture for FM-01E. It is not an enhancement/backlog item and does not change the status or priority of any EN-* entry. The remaining design decisions and implementation gates are recorded in the FM-01E Financial Domain & Ledger Foundation document.


## Core-parity implementation note — 24 December 2026

The Lending and Lending Pool account/Pool projection work authorised under DEC-057 is a required FM-01E core-parity dependency, not an optional EN-* enhancement. Draft PR #197's historical Cash review is also a legacy-parity restoration, not a new EN-* enhancement and not a change to the already production-verified EN-P2-01 legacy workflow. It is tracked in the Feature Register, Product Roadmap and [D3 Lending/Pool implementation note](FM-01E_D3_LENDING_POOL_POSTINGS.md); no optional backlog item was promoted or reprioritised by this scope approval.


## PR #175 delivery checkpoint — 24 December 2026

PR #175 is the initial staging-only Personal Lending / Lending Pool workspace slice. The user reports that the preview is working but has some issues; the individual symptoms were not itemised in this checkpoint and must not be represented as resolved. This checkpoint records the observed partial acceptance only. Further defect triage and full parity work are deliberately held for a later scoped follow-up. Do not treat this slice as complete module acceptance.

Remaining parity is held: full legacy interest-position/carry-forward and ±5-day month-boundary behaviour; borrower PDF and complete chronological statements; Pool funding/adjustment edit-delete and complete audit lifecycle; date-specific reconciliation; all Lending/Pool account-reference deletion guards; historical Cash include/exclude and linked effects; and full browser/iPhone/Home Screen/desktop regression. Original principal editing remains separately approval-gated under EN-P4-01. No financial rule is changed by this checkpoint.


## EN-FM-UX-04 — Shared design-system foundation

| ID | Area | Improvement | Value / scope | Priority | Status |
|---|---|---|---|---|---|
| EN-FM-UX-04 | Product-wide design system | Audit and evolve existing semantic tokens, reusable primitives, financial patterns, responsive page shell, accessibility and preview/test gallery. | Build one coherent, premium and accessible visual language before Dashboard and module redesigns. Existing starter primitives must be extended, not replaced with an unrelated system. Specification: `docs/DESIGN_SYSTEM_FOUNDATION.md`. | P1 | In progress (specification complete; staging implementation PR #179 merged) |


### EN-FM-UX-04 implementation checkpoint — 24 December 2026

The shared-system implementation was merged via PR #179 to `staging-next` as `aca425637d6c5d5ed8dfc57c81b778db8f135681`. It adds semantic tokens and reusable presentational financial patterns with tests; it does not integrate them into financial workflows. The design-system implementation slice is delivered; broader product-wide adoption remains ongoing and must be tracked as separate module work.


## 24 December 2026 — Dashboard prototype status update

- EN-FM-UX-01: research/blueprint and shared design-system foundation are complete for their approved slices; product-wide modernisation remains In progress.
- EN-FM-UX-02: high-fidelity synthetic Dashboard prototype is now in implementation on a separate staging feature branch. Review, responsive/device validation and documentation remain open. Runtime integration requires separate approval.


## EN-FM-UX-02 — Dashboard visual concept revision 2 — 24 December 2026

Status: In progress; PR #180 subsequently merged to `staging-next` as `e9588a989e008080606f2a739179850e6162d1d8`. Revision 1 was rejected as insufficiently differentiated from the existing dashboard. Revision 2 changes composition and visual hierarchy: dark financial-position hero and illustrative asset mix, money-flow allocation narrative, priority rail, compact goal progress and editorial activity feed. Synthetic fixtures only. Runtime data binding, real calculations, navigation, persistence and financial-rule changes remain deferred and separately gated. Acceptance still requires exact-head CI, Pages preview, iPhone Safari/Home Screen shortcut review and explicit user acceptance. See DASHBOARD_PROTOTYPE.md and DASHBOARD_VISUAL_REVISION_2.md.

### EN-FM-UX-02 validation checkpoint — 24 December 2026

Superseded by the Dashboard usability refinement checkpoint below. The earlier Pages URL used the legacy project; use `mymoney-next-staging` for the Next frontend prototype.

### EN-FM-UX-02 — Dashboard usability refinement checkpoint — 24 December 2026

PR #180 was open at this historical checkpoint and subsequently merged to `staging-next` as `e9588a989e008080606f2a739179850e6162d1d8`. The concept now includes a preview-only section customiser, transparent formula-based money insight, selectable Quick Capture concept feedback, dynamic date text and complete masking of sample financial amounts. These are design/usability validation interactions, not live personalisation, AI, transaction creation or persisted preferences. The wrong-preview issue was traced to the legacy `mymoney-staging` Pages project; use `mymoney-next-staging` for the Next frontend. Code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` passed Actions run `51531126791`; the exact code/test head was deployed and content-checked at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard. Later PR commits only reconcile documentation. iPhone review remains pending. Runtime data integration, AI, alerts and actual Quick Add remain separate backlog items.


## EN-FM-UX-05 — Product-wide theme preference

| ID | Area | Enhancement | Value / expected behaviour | Priority | Status |
|---|---|---|---|---|---|
| EN-FM-UX-05 | Product-wide appearance | Provide an application-wide Light / Dark / System appearance setting, with a clear current-mode indicator, accessible contrast and a persisted user preference. | Lets users choose comfortable viewing conditions consistently across Dashboard and every module; System follows the device preference unless the user explicitly selects Light or Dark. Define theme tokens, chart/semantic colour behaviour, dialogs, forms and focus states before rollout. The Dashboard prototype's local Light/Dark switch is only a visual validation step and is not the global implementation. | P2 | Proposed — requires app-shell/theme architecture and separate prioritisation |

## Product-wide modernisation scope — 24 December 2026

The user's confirmed scope is all My Money modules, not Dashboard alone. The Dashboard prototype is the first visual milestone; the complete product-area inventory and staged delivery/acceptance process are in [PRODUCT_WIDE_MODERNISATION_PROGRAM.md](PRODUCT_WIDE_MODERNISATION_PROGRAM.md). This is programme scope, not a new optional enhancement and not permission to change financial behaviour. Keep the canonical FM-01E–FM-01K sequence and DEC-036 parity gates. The global Light / Dark / System preference remains a separately tracked enhancement (EN-FM-UX-05), to be designed as a shared app-shell capability rather than implemented only inside Dashboard. PR #180 is merged to `staging-next`; PR #181 is the separate open route-fix PR at the documented head in the PR history audit.


## Dashboard integration status — 24 December 2026

EN-FM-UX-02's high-fidelity synthetic concept and theme interaction have been reviewed by the user. PR #180 already connects the explicit showcase route through main.tsx, and the route has passed exact-head Pages/browser verification. The extra App.tsx routing wrapper proposed in PR #181/#183 was redundant and has been removed; PR #183 is documentation-only. This does not complete Dashboard functionality: the concept still uses synthetic fixtures, and DEC-059 now authorises a separate staging-only read-only integration with available workspace records and approved projections. Do not mark EN-FM-UX-02 or Dashboard complete until that integration, unavailable-source states, navigation handoffs, responsive/accessibility checks and cross-module regression are accepted. Product-wide Light/Dark/System persistence remains separately tracked by EN-FM-UX-05.


## Dashboard runtime integration — PR #184 — 24 December 2026

DEC-059 implementation is underway in PR #184. The concept fixture values are being replaced by a read-only WorkspaceSnapshot selector backed by approved account/Lending/Pool projections; period flow and recent activity derive from dated source records; future records are excluded from actuals; Pool remains separate; and missing Budgets/Goals/Recurring/portfolio/liability sources show honest not-connected states. Quick Capture hands off to Activity rather than creating a parallel save path. Keep Dashboard and EN-FM-UX-02 In Progress until exact-head CI, deployed preview, mobile/accessibility/cross-module regression and user acceptance pass. PR #183 was closed unmerged as superseded; PR #180 already contains the showcase route.


### Dashboard integration verification — 24 December 2026

PR #184 code head 1fa8c70769d1fd68e2406806ecc4189b97fec115 passed exact-head typecheck, lint, unit tests and build (Actions 51541341260), deployed successfully to the exact-head Pages preview https://ef349bc6.mymoney-next-staging.pages.dev/?showcase=dashboard, and passed browser checks for actual staging workspace values, no old fixtures, date-effective balances, Pool separation, unavailable states, masking, theme, layout, Quick Capture handoff and Activity/Accounts navigation. No records were modified. Keep Dashboard In Progress until user iPhone/Home Screen review and explicit staging acceptance; default-route cutover and merge are not yet approved.



## Dashboard default Home integration candidate — 24 December 2026

The user authorised promotion of the already merged PR #184 workspace-backed read-only Dashboard from the explicit showcase route to the normal Home route on staging only. Candidate branch: `feat/dashboard-default-staging-home`. It also adds iPhone-safe bottom navigation (Home, Activity, Accounts, More). This is delivery of the selected EN-FM-UX-02 Dashboard milestone, not a separate optional enhancement. It must pass exact-head CI, deployed normal-root Pages preview, browser/mobile/accessibility/cross-module regression and explicit user acceptance before merge. Do not change financial behaviour or promote to production. Keep product-wide modernisation active; Transactions & Accounts (FM-01E) remains next.



### EN-FM-UX-02 — default Home staging verification — 24 December 2026

PR #187 exact head `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86` passed Actions run `51547119904` and deployed successfully at https://32d93121.mymoney-next-staging.pages.dev/ (deployment `32d93121-a3a5-46bf-ae85-53432196c20b`). Browser verification `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` confirmed the normal root route now serves the workspace-backed Dashboard and validated data labels, real staging figures, no legacy fixtures, controls, Quick Capture handoff and primary navigation. No financial records changed. Actual iPhone viewport/safe-area visual validation and user acceptance remain open; PR #187 is not merged. Keep EN-FM-UX-02 and Dashboard In Progress until acceptance.


### Dashboard control hierarchy refinement — 24 December 2026

User-approved direction: contextualise controls instead of grouping unrelated actions in an overflow menu. Hide/show balances belongs on Financial Position; Customize belongs beside the Dashboard introduction; app-wide theme belongs in Settings. Current Dashboard preview exposes appearance inside Customize as a temporary local-only control; persistent Light/Dark/System preference and cross-module application remain a Settings & Platform backlog item. No financial-rule or data changes.


### Dashboard-wide Hide/Show control — 24 December 2026

The privacy toggle is a Dashboard-level control, not part of Financial Position. Its placement is beside the introduction actions, in the order **Add a record → Hide/Show → Customize**. It remains available even when Financial Position is unchecked in Customize. When enabled, it masks every rendered monetary amount across visible Dashboard sections (account balances, money-flow totals/breakdown/insight and recent-activity amounts) while retaining dates, labels, descriptions, counts and percentage context. It is display-only: calculations, projections, source records and other modules are unchanged. Customize controls section visibility independently and must not reset the privacy state. The global preference is currently component-local preview state and is not represented as persisted or app-wide.


### Hide/Show refinement verification — 24 December 2026

The implementation commit `413b9794e2ca00b38964f0b17393efbdeed2f960` passed GitHub Actions run `51553474815`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The subsequent branch-head commits are documentation-only. The matching code was deployed successfully in Pages preview `https://c2314a9b.mymoney-next-staging.pages.dev/` (deployment `c2314a9b-3630-4bf9-ae96-39ffd9bb60e0`, commit `22e9aad4a5f8e1fc436a8dc4fa58659350047b41`). Browser verification run `eda99bd7-4ccf-4fea-8eba-5ae5a4b0d933` confirmed action order, masking of all visible monetary values, Hide/Show availability and operation with Financial Position hidden, independent section visibility/reset, and Quick Capture no-save handoff. No financial records were changed. The browser could not explicitly set a mobile viewport; actual iPhone Safari/Home Screen review remains pending. PR #187 remains open/unmerged pending user staging acceptance and explicit merge approval.


### Dashboard parity follow-ups from legacy comparison — 24 December 2026

The older Dashboard preview is a useful capability reference, but its displayed metrics and payment/category rows were hard-coded showcase fixtures. Do not restore those sample values. Rebuild the following from canonical workspace records and owning-module projections:

| ID | Related feature | Enhancement idea | Rationale / safe implementation | Priority | Status |
|---|---|---|---|---|---|
| EN-DASH-01 | FM-01 Dashboard | Add a six-month income/expense trend visualisation from dated canonical transactions. | Canonical data; zero months retained; current month marked partial. | P2 | Implemented — PR #188 merged to staging-next |
| EN-DASH-02 | FM-01 Dashboard | Add a category-level spending breakdown for the selected period. | Canonical expenses; Uncategorised retained; mismatches disclosed. | P2 | Implemented — PR #188 merged to staging-next |
| EN-DASH-03 | FM-01 Dashboard | Integrate upcoming commitments and a Financial Health summary. | Wait for canonical Payments & Recurring and Budgets/Goals data; do not fabricate reminders, due dates, budget states or savings rates. | P2 | Deferred — module dependencies |
| EN-DASH-04 | FM-01 Dashboard | Reconcile the asset strip with Investments, Lending and Wealth projections. | Show investment holdings, lending receivables and liabilities only when source projections are available; keep Lending Pool separate and prevent double counting. | P1 | Deferred — projection/parity audit |
| EN-DASH-05 | FM-01 Navigation | Ensure persistent Home, Activity, Accounts and More navigation is discoverable on desktop and mobile. | Compare the default Home shell with submodule navigation and retain the agreed four-item primary navigation without duplicate controls. | P2 | Proposed |
| EN-DASH-06 | FM-01 Dashboard | Add clear trends/context to the summary metrics and handle empty or partial periods. | Adds decision-useful context only when sufficient real data exists; no invented comparison percentages. | P3 | Proposed |


### Dashboard follow-up UX verification — 24 December 2026

Current branch head `a30fc73f0dfd997aa7e0279d5161ab4e02b2ffe5) passed GitHub Actions run `51555383553`: TypeScript typecheck, ESLint, all unit tests and production build. A preceding intermediate run failed because the App-level accessibility test still expected the old "Hide balances" label; the assertion was corrected to "Hide amounts"/"Show amounts", and the final run passed.

Exact-head Pages preview `https://f53c1ee3.mymoney-next-staging.pages.dev/` deployed successfully (deployment `f53c1ee3-3e23-4770-a843-5eab25c52843`). Browser smoke run `eefe3bc3-7511-4644-bb9d-c9182d66e3d9` passed all four exact-head checks: Customize close button, Escape dismissal, dynamic privacy action label, and Overall-specific heading. A prior preview browser run `72dbac7f-fd5c-42b7-8aab-4a9a67e275ae` additionally verified Customize reopen/section toggles and no data mutation. Exact viewport dimensions could not be obtained; real iPhone Safari/Home Screen and safe-area review remain outstanding. PR #187 remains open and unmerged pending user acceptance.


### EN-DASH-01 / EN-DASH-02 implementation status — 24 December 2026

Both enhancements are implemented on PR #188 and passed automated verification (Actions run `51560753454`: TypeScript, ESLint, 160 tests, production build). The app-code preview https://4569ac3a.mymoney-next-staging.pages.dev/ passed browser run `18c46838-5a90-41b5-be21-3a36bf0ab8b0`. Both are **Implemented on staging-next**. User staging review passed; PR #187 merged first, followed by PR #188 on 24 December 2026. Exact-head CI and both Pages previews succeeded.

### EN-DASH-01 / EN-DASH-02 merge confirmation — 24 December 2026

PR #188 merged to `staging-next` at `4e0aeee8ec6d1ded572f03fe2f16785df920987d` after user staging acceptance. Exact reconciled-head Actions run `51562486118` passed TypeScript, ESLint, unit tests and production build. Exact-head Pages deployments succeeded for both `mymoney-next-staging` (`https://6317adcf.mymoney-next-staging.pages.dev`) and the legacy `mymoney-staging` project (`https://2f811f8c.mymoney-staging.pages.dev`); the modern Next preview is the authoritative app preview. Two separate Cloudflare Workers preview-build checks failed: `mymoney-app` because its Wrangler configuration lacks a `previews` block, and `docs-fm03-isolation-audit-2026-12-23` because its build token belongs to a departed organisation member. These are not the successful Pages deployments and no Worker was deployed by this PR; track the infrastructure/build-token issues separately. PR #188 changes frontend Dashboard views and documentation only. No production `main` changes.


## FM-01E Activity / Accounts approved hierarchy — 24 December 2026

This is required core FM-01E implementation, not an optional enhancement. Activity summary cards must derive from canonical workspace transactions and respect the selected Activity period while remaining independent of search and non-period filters. Accounts must present the combined total balance first, Add account immediately below it, then the account list; Bank & other accounts and Cash Wallet remain separately disclosed. PR #189 is only a synthetic prototype; integrated module and iPhone acceptance are tracked in the separate implementation PR. No EN-* backlog priority is changed.


### UX consistency: Activity / Accounts versus Home — in progress — 24 December 2026

- **User feedback:** actual iPhone screenshot showed Activity/Accounts using a visibly different UI language from Home.
- **Reference:** workspace-backed Home Dashboard (`frontend-next/src/dashboard/DashboardPrototype.tsx` + `DashboardPrototype.css`).
- **First slice:** PR #190 aligns Activity/Accounts surfaces, navy/lime palette, typography, card shape/elevation, controls, shell branding and mobile SVG line icons.
- **Validation still required:** exact-head CI + Pages deployment + user iPhone Safari/Home Screen review. Check 320–430px widths, safe-area/footer clearance, touch targets, long INR values and text scaling.
- **Programme follow-through:** apply the shared design-system contract to every module as its redesign begins; do not treat this first slice as full design-system adoption.


### Global shell duplication / route-dependent navigation — root cause addressed in PR #190 — 24 December 2026

- Root cause: DashboardPrototype had its own header and bottom tabs and bypassed App.tsx; other modules used App.tsx. Activity/Accounts could also show a contextual fifth mobile tab.
- PR #190 refactors all routes to use the single App shell and fixes primary mobile navigation to Home / Activity / Accounts / More.
- Validate shared header consistency, four-tab consistency, desktop sidebar, mobile safe-area/footer clearance, and no duplicate navigation across every route. Extend this rule to all future modules.


## FM-01E required parity backlog — source audit — 24 December 2026

The detailed evidence and classifications are in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md). These are required Preserve/Improve obligations, not optional EN ideas:

- **FM01E-PAR-01:** lossless workspace contracts for optional/null legacy fields and unknown source properties.
- **FM01E-PAR-02:** integrate the approved canonical D3 account projection for account balances and reconciliation, including historical Cash and Lending/Pool effects.
- **FM01E-PAR-03:** complete account deletion reference checks for transactions and all integrated Lending/Pool/Recurring/liability records.
- **FM01E-PAR-04:** historical unlinked Cash review with Link only / Link and include / intentionally unlinked, atomic linked-interest update, preview, audit and rollback.
- **FM01E-PAR-05:** Lending principal events in Activity and account details without double counting linked interest.
- **FM01E-PAR-06:** recurring-linked transaction edit/delete and occurrence consistency, coordinated with FM-01F.
- **FM01E-PAR-07:** complete supported audit/Data Health review and export parity; reports and full backup/import remain owned by FM-01I/FM-01J.

Do not mark these Deferred or reduce their scope without user acceptance. The recommended implementation dependency order is in the audit. No financial-rule changes are implied.


## FM-01E parity backlog — FM-01E-01 progress — 24 December 2026

- **FM01E-PAR-01 — Partial implementation:** version-1 workspace validation now accepts documented null/absent opening dates and transaction account links; unknown account types/kinds and extra record properties survive load; unknown kinds are not posted. Adapter/store integration for malformed non-string source values and complete raw-record import remains outside this slice.
- **FM01E-PAR-03 — Partial implementation:** pure registry covers all D1-known relationship families; account deletion now checks all relationship collections currently available in the workspace, including nested Lending repayments, Cash adjustments, reconciliations and Account-sourced Pool funds. Recurring templates, payment commitments and Cash legacy review collections are not yet live and must be wired when integrated.
- **FM01E-PAR-02, 04, 05, 06, 07:** remain open and unimplemented in this slice.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## FM-01E-02 — unified account balance integration progress — 24 December 2026

- **FM01E-PAR-02 — Partial implementation (draft PR #194):** a common read-only workspace selector now composes ordinary D3 account postings with the existing Lending/Pool projection and is used by Accounts overview and date-specific reconciliation balance calculation. Focused unit and workspace tests were added. This does not close the item.
- Still required: full differential comparison against the legacy accountBalance/accountBalanceBreakdown oracle; issue review UI or safe disclosure; verified refresh after Lending/Pool mutations; account-detail/reconciliation surface audit; performance and iPhone/desktop review.
- **Acceptance blocker:** reconcile the conflict where PR #192 docs specify unknown historical kinds as non-posting but D3 code applies a legacy outflow rule. Do not silently choose either interpretation.
- PR #194 remains draft/unmerged and depends on PR #192. Exact-head CI, correct-project staging deployment and user acceptance are pending.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


## FM-01E isolated synthetic test workspace — 24 December 2026

The deterministic synthetic workspace from PR #193 has been consolidated into the FM-01E-02 account-balance branch (merge commit `0eb7a6ec2a28d57429ce5121aabf1bb82c724fbf`). It uses a separate storage key and explicit staging/local `?testData=1` activation, with confirmation-gated load/reset. It is a validation aid only: it does not close historical Cash review, full Lending Activity, recurring lifecycle, audit/export or other open FM-01E parity gaps. Exact-head CI and user iPhone review remain required.


## Personal Lending design-system alignment — 24 December 2026

Required product-wide UX modernisation follow-through: align the existing Personal Lending and Lending Pool workspace with the accepted Home / Activity / Accounts design language. This is a UI-only delivery slice, not a new financial feature or a change to the canonical module sequence. Track implementation and acceptance in [FM-01G Personal Lending UX Modernisation](FM-01G_PERSONAL_LENDING_UX_MODERNISATION.md). Do not mark the wider Lending module complete; existing parity gaps from PR #175 remain open.


## Shared shell / design-system consistency corrections — 24 December 2026

User-reported gaps are active correctness/usability work, not optional backlog: standardise Personal Lending dialogs/forms, preserve route/navigation state when opening More modules, propagate global dark mode to every module, and include all More modules in Dashboard Customise. Implementation tracked in APP_SHELL_THEME_CUSTOMISATION_UX.md and PR #196. Do not defer or mark complete before exact-head verification and user review.


**Verification checkpoint — PR #196:** Exact-head Pages build and deployment succeeded for code head 3042f79f020cd6a839eaada2822b7a2ebf1f8de5 (deployment 4670814d-515e-4cfc-a37e-457335a3ce11). Browser smoke test confirmed all ten module shortcuts/customisation, More route state, theme toggle state and standard Lending dialogs. Dark palette screenshots, browser Back/Forward, Vitest/ESLint, iPhone and accessibility checks remain open. Do not close this work until those gates and user acceptance are satisfied.


### PR #196 user-review correction — 24 December 2026

The initial shared-shell implementation did not fully match the intended UX. Follow-up corrections are being made on the same staging PR: (1) use a 16px minimum for mobile editable controls to prevent iOS Safari focus zoom without disabling user zoom; (2) keep More as the final permanent tab, retain one contextual module tab immediately before it even while visiting More or another permanent tab, and replace that contextual tab only when a different More module is opened; module pages also provide a clear Back to More route; (3) improve dark-mode text contrast across secondary/helper content and Dashboard widgets; and (4) limit Dashboard Customise to independently configurable Dashboard widgets, including Past six months and Spending categories, not all More modules. See `APP_SHELL_THEME_CUSTOMISATION_UX.md` and DEC-061. These changes remain unmerged and staging-only; manual iPhone contrast/interaction review and automated tests are still required.


### Latest navigation and dark-mode review correction — 24 December 2026

- The four permanent destinations are ordered Home, Activity, Accounts, More, with **More always the final tab**.
- One contextual tab is retained immediately before More once a More module has been opened. Visiting More or another permanent tab does not remove it. Selecting it returns to that module.
- Opening a different module from More replaces the retained contextual tab; no additional tabs accumulate. The contextual tab uses that module's own assigned icon and label in both desktop and mobile navigation.
- Dark-mode Activity summary figures (Income, Expense and related values) must use the primary readable text token at full opacity; supporting labels use the readable muted-text token. The explicit summary-card contrast override is part of PR #196.
- These corrections supersede earlier PR #196 wording that described replacing the fourth navigation slot or rendering the contextual tab only while its module was active. They remain staging-only until exact-head build, automated tests, browser checks and user review are complete. No production or financial behaviour changes are included.


### Exact-head verification update — 24 December 2026

- PR #196 code head `ef4cad9fe11129f9f53b7b3adcfb9845808991e2` completed the Cloudflare Pages `npm run build` successfully (TypeScript project build + Vite production build) and deployed successfully to the isolated `mymoney-next-staging` preview: `https://90cb0ee3.mymoney-next-staging.pages.dev`, deployment `90cb0ee3-a721-448f-b5e9-57d916327cca`.
- Read-only browser regression on the earlier source-equivalent navigation build verified Home / Activity / Accounts / contextual module / More ordering, More-last placement, contextual tab persistence when visiting More, replacement by a second module, correct module-specific icon/label and no visible runtime errors. The automation rendered desktop only; iPhone bottom-tab behaviour remains for user review.
- The first dark-mode browser assessment reported Activity as light despite the theme switch state changing. The latest code now explicitly applies the design-system dark tokens at the shared App shell and gives Activity summary figures explicit high-contrast text. The latest visual contrast still requires confirmation on the preview and on the user's iPhone.
- Vitest and ESLint have not been executed; do not treat the successful production build as a substitute. PR #196 remains draft/open/unmerged. No production or financial data changes occurred.


### PR #196 merge record — 24 December 2026

PR #196 (shared shell, More-last contextual navigation, global appearance and Dashboard-only widget customisation) was approved by the user after staging review and merged into `feat/fm01g-lending-ux-modernisation` on 24 December 2026. Merge commit: `e868eb626921e57ebb2545d9499d9cc6444b37c4`. This is the intended stacked-PR integration into PR #195's feature branch; it is **not** a merge to `staging-next` or production `main`. PR #195 remains the next parent integration step, itself stacked on PR #194. The successful exact-head Pages build and preview review are recorded above; Vitest/ESLint and real-device mobile/theme acceptance were not claimed as automated checks. No financial data or financial rules changed.


## PR-chain consolidation — 24 December 2026

PR #193's synthetic validation workspace and PR #194's unified account-balance implementation are preserved in consolidated PR #195. PR #193 and PR #194 are closed as superseded; no work was discarded. PR #192 remains the foundation PR to `staging-next`, and PR #195 is its single downstream integration PR. The remaining FM-01E parity items listed above remain open; this consolidation does not mark FM-01E complete.


## Consolidated PR #195 verification — 24 December 2026

Exact source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102`: TypeScript, ESLint, all unit tests and production build. Isolated `mymoney-next-staging` preview and user iPhone review remain pending. The open FM-01E parity items above are unchanged and are not closed by this verification.


## Active core-parity clarification — FM-01E-05 — 24 December 2026

Lending principal events in Activity/account history are an existing-product parity requirement, not an optional backlog enhancement. They are being implemented in draft PR #198 from the canonical Lending/Pool projection. Do not move this item to the enhancement backlog or treat a visual-only Activity implementation as complete. Recurring-linked lifecycle remains coordinated with FM-01F; reports and full backup/import remain FM-01I/FM-01J.


### FM-01E-05 scope refinement — account-funded Lending Pool contributions

PR #198 also surfaces account-funded Lending Pool contributions as account outflow events because the canonical projection includes these movements in the source account balance. Lending Pool-funded loan disbursements and Pool-directed repayments remain exclusively in the Pool view. Cash-funded Pool contributions without an explicit Cash Wallet reference remain unlinked; no wallet is inferred. This refinement supersedes any earlier sentence in the PR #198 checkpoint that broadly said all Pool movements are excluded from account Activity.

### PR #198 verification update — 24 December 2026

Exact source/test head `b071db67030183a22ec6462a9c600c44068882ab` passed GitHub Actions run `51630018159`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact source/test head successfully as deployment `8d50416b-670c-4a2d-bf01-9d530605f35a`, preview `https://feat-fm01e-05-linked-activit.mymoney-next-staging.pages.dev`. Read-only fetch confirmed the app, isolated More/test-workspace route and Activity route render.

Interactive QA found the Test workspace panel, but the browser automation environment auto-dismisses the native `window.confirm()` dialog used by Load sample data. The synthetic fixture was not loaded, so the live Activity/account-detail fixture assertions and iPhone visual acceptance remain pending; do not claim those passed. The user can load the sample data and accept the native confirmation on the isolated `?testData=1` preview. No normal staging or production storage is touched. PR #198 remains draft/open/unmerged; `staging-next` and production `main` are unchanged.


## User staging QA findings — Personal Lending form and Cash Wallet — 24 December 2026

The user reported five acceptance blockers in the Next Personal Lending workspace: optional inputs are incorrectly browser-required; Lending Purpose lost the legacy dropdown values; Cash repayments fail account validation; opening a second loan leaves Principal lent disabled; and Lending's Cash option is not reliably bound to the canonical Cash Wallet account.

The corrective implementation is being carried on draft PR #198 only. It makes optional mobile/note fields optional, restores the legacy Purpose choices (Personal, Emergency, Business, Education, Other), clears stale loan/repayment IDs when resetting a new form, preserves the intended principal lock only while editing an existing loan, and synchronizes the selected account ID whenever Account/Cash/Lending Pool mode changes. Cash mode explicitly selects a workspace account whose type is Cash and labels it Cash Wallet; opening an existing Cash repayment with a missing historical account reference defaults the selector to the existing Cash Wallet without silently changing the saved historical record until the user saves. Regression tests cover optional-field validation, the Purpose options, second-loan principal availability and Cash Wallet selection.

These are form/parity corrections; no interest, principal, repayment, date, balance-affecting or Pool calculation rule is changed. Cash-funded Lending Pool contributions without an explicit Cash Wallet reference remain governed by the existing canonical projection contract and are not inferred as wallet movements. Exact-head CI, isolated Pages preview and interactive staging/iPhone acceptance must be rechecked after these changes. PR #198 remains draft/open/unmerged; staging-next and production main remain unchanged.


## Add-funds Cash Wallet correction — 24 December 2026

Follow-up staging QA found that the Lending Pool Add Funds form still exposed “My own cash” rather than the actual Cash Wallet. This was not merely a label issue: the old form saved Cash as an unlinked source and did not debit the user's Cash Wallet. The corrected form labels the source “Cash Wallet”, requires selection of the existing workspace account with type Cash, validates the amount against that wallet's projected balance, and saves its accountId. The canonical projection now posts both sides atomically: debit the selected Cash Wallet and credit the Lending Pool. A Cash source with an invalid/missing wallet reference is not silently linked. Historical legacy Cash Pool-fund records without accountId remain unlinked and retain their prior treatment; no wallet is inferred for old records.

Regression coverage added for UI selection/saving, canonical Cash Wallet debit, Pool credit, and preservation of legacy unlinked Cash records. This is a parity correction to the intended real-wallet linkage; it does not alter loan principal, repayment, interest, month-count, or Lending Pool over-lending rules. Exact-head CI, fresh isolated Pages preview, and interactive/iPhone acceptance remain pending. PR #198 remains draft/open/unmerged; staging-next and production main are unchanged.


## PR #198 final verification and staging merge checkpoint — 25 December 2026

PR #198 (FM-01E-05) exact implementation head `3d6fcc44af7380c000123adbad0195c4b808c6f7` passed GitHub Actions run `51717180480`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head also deployed successfully to the isolated Cloudflare Pages project `mymoney-next-staging` as deployment `82217bb1-69d6-47f4-bbfc-573b27404a30`, preview `https://82217bb1.mymoney-next-staging.pages.dev`. Read-only smoke fetch confirmed the Personal Lending route renders. This smoke fetch did not load synthetic fixture data or prove all Activity/account-history scenarios; do not represent it as fixture-based acceptance. The user requested documentation and merge after reporting the staging check passed; the remaining scenario-level manual QA is not separately itemized as independently verified.

PR #198 is approved for merge into `staging-next` only. This does not authorize production `main`, Worker, D1, Drive, OAuth, API or real-data changes. The separate Cloudflare Worker build failure reported by the integration bot is outside this frontend-only PR (no Worker source is changed) and is not a successful Worker deployment. Keep FM-01E broader parity status open until its remaining explicitly tracked gaps are closed or accepted. Do not start FM-01F solely because this slice merges.


## FM-01E required-parity status — 25 December 2026

PR #197 (historical Cash review) and PR #198 (Lending Activity/account-detail principal events and Cash Wallet Pool funding correction) are merged into `staging-next`; the user confirmed the post-merge staging check passed. These are required legacy-parity restorations, not optional EN-* enhancements. No enhancement priority or financial rule is changed by those merges. FM-01E remains In Progress; broader balance/reconciliation differential coverage, Data Health and audit/export parity remain required. Full reports and backup/import continue under FM-01I and FM-01J respectively.


## PR #199 exact-head verification checkpoint — 25 December 2026

PR #199 code/documentation head `739828d6b1d29cc12508051bad307f00f48aa116` passed GitHub Actions run `51758767754`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head deployed successfully to the isolated `mymoney-next-staging` Pages project as deployment `d8c909a8-f001-4a44-8231-f440828344d9`, preview `https://d8c909a8.mymoney-next-staging.pages.dev`. A read-only fetch of the synthetic Accounts route confirmed the app and Accounts page render. This did not expand an account's detail panel or exercise a projection warning with malformed fixture data; no sample data was loaded and no records were changed by the check. User iPhone/device acceptance remains pending.

PR #199 remains open and unmerged to `staging-next`. Its scope is diagnostic/presentation-only: issue code, field and account context are retained and account-associated projection warnings are displayed in Account Details. No balance formula, date treatment, source record, financial rule, production service or real financial data is changed. Keep FM-01E In Progress; full differential legacy balance/reconciliation breakdown coverage and the other recorded parity gates remain open.


## PR #199 merge and next FM-01E-02 parity slice — 25 December 2026

PR #199 (`FM-01E-02: surface account balance projection review issues`) is merged into `staging-next` as `aaccbb32531c0f16cdf02c95bad671fbecd87496`. The exact latest PR head `64772b84ae52397da5e7cd8b6e66ded5e387a5aa` passed Actions run `51759759700` (TypeScript, ESLint, unit tests and production build). The merged commit deployed successfully to the isolated `mymoney-next-staging` Pages preview `https://22545617.mymoney-next-staging.pages.dev`. The user reported staging acceptance. Production `main` remains untouched.

The next required slice is underway on `feat/fm01e-02-balance-breakdown-parity`: restore the legacy `accountBalanceBreakdown` visibility contract in the modern Accounts UI and date-specific reconciliation preview. The unified projection already composes ordinary Account postings and Lending/Pool postings into the calculated balance, but its workspace-facing read model previously exposed only the final balance. This slice adds component-level breakdown values (opening, income, outflows, transfers, principal lent/repaid, Pool funding, Cash adjustments, undated records and calculated total) derived from canonical projections, then exposes them in expandable Account Details and reconciliation preview. It does not alter posting signs, balance formulas, reconciliation snapshot semantics, or any financial rule.

Regression coverage includes a differential fixture with the same expected component totals as legacy `main:index.html` `accountBalanceBreakdown`, plus date-specific exclusion of future movements. Exact-head CI, Pages preview, manual/device acceptance and remaining edge-case oracle coverage are pending. FM-01E remains In Progress. No FM-01F start, production `main`, Worker, D1, OAuth, Drive, API or real-data change is authorised.


## PR #200 exact-head verification checkpoint — 25 December 2026

PR #200 code head `03a22a0d8e0eeb5b86ba874ee81d2856a806251d` passed GitHub Actions run `51760523355`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. Exact-head deployment `8764a41d-6f63-4e73-b3e0-1fe67fccfe94` built and deployed successfully to the isolated `mymoney-next-staging` Pages project at `https://8764a41d.mymoney-next-staging.pages.dev`. A read-only fetch confirmed the Accounts route renders; no sample fixture was loaded and no workspace records were changed by the smoke check. User iPhone/device acceptance remains pending.

PR #200 adds read-only component breakdowns to Account Details and date-specific reconciliation preview, preserving canonical posting sources and reconciliation snapshot semantics. It includes legacy-oracle expected totals for mixed ordinary/Lending/Pool events, future-dated exclusion and undated counts. It does not change posting formulas or financial rules. PR #200 remains open pending user review and explicit merge approval. Production `main` remains untouched.

PR #199 is merged into `staging-next` as `aaccbb32531c0f16cdf02c95bad671fbecd87496`; exact-head Actions run `51759759700` passed and merge preview `https://22545617.mymoney-next-staging.pages.dev` deployed successfully. FM-01E remains In Progress: broader differential coverage and other parity gates are still outstanding.


## PR #200 staging acceptance — 25 December 2026

The user confirmed **Passed** for the PR #200 iPhone staging review. Record this as user acceptance of the Account Details balance breakdown and date-specific reconciliation breakdown slice. Exact implementation-head Actions run `51760523355` passed TypeScript, ESLint, unit tests and production build; latest documentation-head Actions run `51760741779` also passed. Exact implementation-head Pages preview: `https://8764a41d.mymoney-next-staging.pages.dev`. PR #200 remains open pending explicit merge approval; user staging acceptance is not merge authorization. Production `main` remains untouched.



## PR #200 merge reconciliation — 25 December 2026

PR #200 (FM-01E-02 account balance breakdown parity) was merged into `staging-next` after the user confirmed iPhone staging acceptance. GitHub confirms PR #200 is closed/merged; merge commit: `4fc96f717b291619f83d927b07da214f918a4387`. Merged staging Pages deployment completed successfully for that exact commit: `https://7de34dcd.mymoney-next-staging.pages.dev` (deployment `7de34dcd-e5b8-474e-819e-c7357c0923b9`). The pre-merge PR head `fda485ac330ddca4d22001ac0eb6eb2bd64ff715` passed GitHub Actions run `51761799284`. User acceptance covers the expandable Account Details component breakdown and date-specific reconciliation calculation breakdown.

This supersedes earlier entries in this document stating that PR #200 was open, awaiting user review/merge approval, or that device acceptance was pending. PR #200 is complete for its scoped UI/read-model parity slice; it does not close FM-01E. Broader differential legacy-oracle coverage, Data Health duplicate/reference/date/amount findings and safe correction navigation, cross-surface/device regression, and audit/export parity remain open. FM-01E remains In Progress; FM-01F is not authorised to start until the remaining FM-01E gates are closed or explicitly deferred/accepted.

The next recommended FM-01E work slice is a source-level audit and implementation plan for broader Data Health findings and safe correction navigation, preserving source records and avoiding silent repair. This is a scope direction only; no financial rule or data-correction behaviour is approved by this note. Production `main`, Worker, D1, OAuth, Drive, API and real financial data remain untouched.


## FM-01E-06 — Data Health review and correction navigation (PR in progress)

Scope: introduce a read-only analyzer for malformed transaction amounts/dates, unavailable transaction/transfer account references, malformed Lending principal/date/due-date and repayment values/dates/IDs, repayments predating the loan, principal over-repayment, unavailable Lending account references, and inconsistent linked interest-income entries. Add legacy-threshold candidate matching for possible duplicate ordinary transactions; exclude Lending-linked interest transactions from ordinary duplicate matching. Review decisions (expected/dismissed findings and intentional duplicate pairs) are persisted in the staging workspace with backward-compatible defaults for older envelopes.

User-facing workflow: findings identify the source record and provide direct navigation into Activity transaction editing or the exact Personal Lending loan/repayment editor. Users may mark a finding expected, dismiss it, restore it to active checks, or mark a duplicate pair “Keep both”. Those review actions do not alter the underlying transaction, loan or repayment. No automatic repair, merge, deletion, posting, balance recalculation or financial-rule change is introduced. The screen explicitly identifies checks that remain deferred because canonical payment-commitment/recurring collections are not yet available in this modernisation slice.

Implementation is on `feat/fm01e-06-data-health-parity`, targeting `staging-next`; this is not merged and has not yet passed CI or user staging acceptance. Automated analyzer, persistence, and UI tests have been added, but their results must be verified in CI before the slice can be called complete. Required follow-up before merge: validate TypeScript/ESLint/unit/build, reconcile any type or runtime issues, compare duplicate scoring and all finding predicates against the legacy oracle, test record navigation and persistence on desktop/iPhone, and verify the exact merged staging deployment. Do not advance to FM-01F while FM-01E gates remain open.

This is a partial Data Health slice, not a claim of complete Data Health parity. In particular, safe correction UX still requires review of every legacy finding class, cross-surface/device regression, and audit/export parity. No source record is silently corrected. Production `main`, Worker, D1, OAuth, Drive, API and real financial data remain untouched.


## FM-01E-06 verification checkpoint — 25 December 2026

Latest implementation commit before this documentation-only reconciliation: `7674dcef5353c6afe2bf0419b78580d9d98d3261`. GitHub Actions run `51763370724` completed successfully: TypeScript typecheck, ESLint, unit tests and production build all passed. The earlier run `51763174780` exposed one ESLint unused-parameter error; it was corrected before the successful run. Cloudflare Pages deployment for the exact implementation commit completed successfully in the isolated `mymoney-next-staging` project: `https://83d186a3.mymoney-next-staging.pages.dev`, deployment ID `83d186a3-1190-4879-9b22-f29625bdce41`. A read-only rendered-page smoke check returned the My Money Next application and synthetic staging dashboard. This does not replace user interaction testing of Data Health, Activity/Lending record navigation, review persistence or mobile layout.

PR #201 remains open as a draft and is not merged. The user must review the exact preview on desktop/iPhone and report acceptance before merge is requested. The successful CI and preview correspond to implementation commit `7674dcef5353c6afe2bf0419b78580d9d98d3261`; this commit appends only this documentation checkpoint, so rerun CI and confirm a fresh preview for the final docs-updated head before asking for acceptance. Production remains untouched. FM-01E remains In Progress.


## PR #201 verification checkpoint — 25 December 2026

Latest implementation commit at this checkpoint: `8cd9a1d420a43c6d37dd0da1213e92333b9fce2e`. The isolated Cloudflare Pages preview for that exact commit deployed successfully at `https://53cbc7ae.mymoney-next-staging.pages.dev` (deployment `53cbc7ae-1254-4923-9263-e3cdfa55ec08`). A prior code checkpoint `7674dcef5353c6afe2bf0419b78580d9d98d3261` passed TypeScript, ESLint, unit tests and production build; subsequent changes add missing-account correction safeguards, direct nested-repayment navigation tests, and avoid account preselection for broken Lending references, so that earlier CI pass is not treated as verification of the latest head. The latest GitHub Actions run remains pending behind an older run that has stayed in progress without publishing job steps/logs. Cloudflare's successful Pages deployment confirms the build/deploy path only; latest-head lint and unit-test status remain unverified.

Static text smoke inspection of the Data Health route succeeded on the earlier `7674dcef` preview, but it is not visual or interactive QA. The installed TinyFish website-qa instructions require a `website-qa` skill argument, while the available automation tool schema rejects that value; interactive browser QA is therefore blocked by the connector contract, not claimed as passed. No user desktop/iPhone acceptance has been received. PR #201 remains a draft, open and unmerged; do not request acceptance or merge until latest-head CI is complete and a valid interactive QA path or user review covers the actual preview. Production remains untouched. FM-01E remains In Progress.


## PR #201 final pre-merge verification — 25 December 2026

This checkpoint supersedes the earlier pending-verification and pending-user-acceptance notes above. PR #201 head `80ec624987a59e65c52b2adc82030244c4abaf6f` passed GitHub Actions run `51764281870`: TypeScript typecheck, ESLint, unit tests and production build all completed successfully. The Cloudflare Pages PR preview for the same head deployed successfully at `https://054c8312.mymoney-staging.pages.dev` (deployment `054c8312-a36a-497e-a0a4-41a1a7b8afde`). The user has now confirmed the staging review passed. Browser automation was unavailable because the TinyFish wallet was below zero; this limitation is not represented as a passed automated browser test. User staging acceptance is recorded separately from that unavailable automation.

PR #201 is ready for its approved merge into `staging-next` only. No production `main`, Worker, D1, OAuth, Drive, API, Cloudflare production configuration or real financial data is changed. FM-01E remains In Progress: this PR closes only its scoped Data Health slice. Remaining full legacy differential coverage, cross-surface/device regression, audit/export parity and other explicitly deferred items remain tracked; FM-01F is not authorised by this merge.


## PR #201 merge and FM-01E remaining-parity audit — 25 December 2026

PR #201 (FM-01E-06 broader Data Health review and correction navigation) was merged into `staging-next` as `b9c11f14bf22da518d20723abca713686609dfeb`. Final PR head: `53f706130b1c4b39203e2223abda2bdcdf778bb3`. GitHub confirms closed/merged. The final docs-updated head deployed successfully to isolated Pages preview `https://9f159fa9.mymoney-staging.pages.dev` (deployment `9f159fa9-69ea-4a51-b1f0-c1cd31f29f23`). The user confirmed staging acceptance. The code head `80ec624987a59e65c52b2adc82030244c4abaf6f` passed Actions run `51764281870`: TypeScript, ESLint, unit tests and production build. Browser automation remained unavailable due to the TinyFish wallet balance; it is not claimed as passed. This supersedes all earlier PR #201 draft/open/pending-acceptance statements. Production `main`, Worker, D1, OAuth, Drive, API, production Cloudflare configuration and real financial data remain untouched.

### Remaining FM-01E parity gates confirmed by source audit
- **Data Health payment/recurring findings:** Legacy `index.html` has one-time payment checks (amount, due date, account, paid transaction linkage/mismatch, overdue reminder) and recurring checks (amount, next due, frequency, account, paused and past-due reminders). Next Data Health currently covers Transactions and Personal Lending only. These findings/navigation are explicitly deferred until canonical Next payment-commitment and recurring collections/modules exist; do not invent substitute records or silently mark this complete.
- **Duplicate review controls:** Legacy offers direct Edit A/B, Delete A/B and Keep both. Next offers Open A/B and Keep both; record editing/deletion remains available through Activity. Track direct delete affordance as a UX parity decision, preserving confirmation and no automatic deletion.
- **Account deletion integration tests:** The pure reference registry covers transactions, both transfer legs, Cash adjustments, reconciliation snapshots, Lending loan and nested repayment references, Account-funded Pool funds, and historical Cash review wallet references. Workspace deletion integration tests currently explicitly cover transaction and historical Cash-review references; add end-to-end guard tests for the other live reference families before closing the safety gate.
- **Legacy-oracle coverage:** Current account-balance tests cover mixed transactions, Lending/Pool movements, future-dated exclusions, undated records and Cash opening dates, but the full legacy behaviour matrix is not yet exhaustively differential-tested. Expand fixtures for edge cases and cross-surface rendering; do not treat a handful of oracle fixtures as full parity proof.
- **Activity/account history:** canonical Lending principal events are integrated into Activity and tested for Account/Cash-only movements, historical non-balance-affecting flags and as-of dates. Continue cross-surface regression for search, filters, period selection, account details and no double-counting of linked interest.
- **Audit export:** Next Audit History already provides summary and detailed CSV exports with tests, readable before/after history and a 250-event retention cap. This is not equivalent to full Reports PDF/CSV parity (FM-01I) or complete legacy JSON backup/import (FM-01J).
- **Device regression:** user acceptance is recorded for individual PR slices, but complete cross-surface/device regression remains a closeout gate.

FM-01E remains **In Progress**. Do not start FM-01F until the remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve all existing financial rules and the staging-only boundary.


## PR #202 — FM-01E-07 checkpoint (2026-12-25)

- PR: https://github.com/Ajay78/mymoney-app/pull/202
- Scope remains test-only: workspace-level account deletion guard coverage now includes Lending loan funding, nested repayment destination, Account-funded Lending Pool, physical Cash adjustment, and reconciliation snapshot references. Data Health regression tests cover legacy duplicate amount/date boundaries, normalized title/token/category scoring, transfer destination matching, and the 100-candidate cap.
- Corrected a test expectation to reflect the legacy score cap of 100; no application implementation or financial rule was changed.
- Exact head `8bd93069b8ce0b26f04ee629be19f68509218e7f`: TypeScript typecheck, ESLint, unit tests, and production build all passed (Actions run 51765441790). Exact-head Cloudflare Pages preview deployed successfully: https://3e745886.mymoney-staging.pages.dev.
- Staging preview is awaiting the user's iPhone/device acceptance. PR remains draft/open and unmerged.
- Cloudflare Worker build notifications for unrelated Worker services were failures and are not frontend CI evidence; no Worker deployment was part of this test-only change.
- Remaining FM-01E gates are unchanged: broader legacy-oracle and cross-surface/device regression; payment commitment and recurring Data Health checks await canonical Next modules; Reports PDF/CSV remains FM-01I; legacy JSON backup/import remains FM-01J.
- FM-01E remains **In Progress**. FM-01F is not authorized by this checkpoint. Production `main`, production Worker/D1/OAuth/Drive/API, production configuration, and real financial data remain untouched.


## FM-01E-08 — broader legacy account-balance oracle matrix (25 December 2026)

Draft PR #203 adds test-only differential checks between `deriveWorkspaceAccountBalances` and the D1 legacy `accountBalanceBreakdown` oracle across mixed transaction types, ordinary transfer legs, Lending principal/repayments, Pool funding, Cash opening dates, historical include/exclude, Cash adjustments, future events and undated references. The oracle now counts linked invalid-date transactions before the Cash exclusion filter, matching the exact legacy breakdown.

DEC-054's atomic historical Cash-opening transfer treatment and PR #198's explicit Cash Wallet-funded Pool movement are documented approved contracts/extensions, not claims of legacy parity. Preserve them; no financial rule is silently changed. PR #203 is test-only; exact-head CI, Pages deployment and user acceptance remain pending. FM-01E stays **In Progress** and FM-01F remains blocked pending the remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

Final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (TypeScript, ESLint, unit tests, production build). Exact-head isolated Pages preview deployed successfully: https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). Earlier failing test run was corrected; final head is green. The change remains test-only. User iPhone/device acceptance is pending; PR #203 remains draft/open/unmerged. No production resource or real data was touched; no browser automation success is claimed.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E-09 account-reference regression — 25 December 2026

The registry's known relationship families remain: transaction source and transfer destination; Cash adjustments; reconciliation snapshots; Lending loan funding and nested repayment destination; Account-funded Pool funding; recurring templates; payment commitments; and historical Cash review wallet references. The Next workspace currently supplies all live families except Recurring templates and payment commitments. New workspace integration tests cover the live supplied families and assert that Cash-sourced Pool movements are excluded from account-reference blocking. This is test-only; no schema or financial logic change. Recurring and payment-commitment wiring remains pending their canonical Next collections and module integration.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## Product transformation guardrails and deferred Data Health — 25 December 2026

Apply the product classification consistently to all backlog items and module audits:

- **Preserve** valuable legacy capabilities and financial meaning.
- **Improve** existing workflows and presentation without changing the underlying financial contract.
- **Enhance** with useful new product value.
- **Consolidate** overlapping workflows while retaining required outcomes and historical data.
- **Retire** only after explicit user approval.
- **Defer** with a named dependency and revisit milestone.

Do not treat a backlog as a dumping ground for reproducing every legacy screen. Evaluate whether the user need is better served by a clearer consolidated experience. Equally, do not drop legacy capabilities or safeguards without an explicit disposition and rationale. Financial formula/date/balance/interest changes remain separately approval-gated.

**Data Health sequencing:** full Data Health, Audit and Corrections is deferred until all applicable canonical modules and record collections are deployed. Keep the current Next slice provisional; do not add piecemeal payment/recurring findings or reference patches before their canonical workflows exist. At the appropriate FM-01J integration point, complete a fresh legacy audit and group the work into one coherent improved experience. Preserve the full set of relevant checks, duplicate-review decisions, historical Cash review, audit context and safe correction behaviour. This is a sequencing decision, not removal from scope.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## 25 December 2026 — PR #208 / #209 reconciliation

- **Completed:** PR #208 documentation reconciliation merged to `staging-next`; PR #209 FM-01E-10 Activity/Lending integration regression merged to `staging-next`.
- **Evidence:** PR #209 exact-head TypeScript, ESLint, unit tests and production build passed; both exact-head Pages deployments succeeded. Two separate Worker build failures were unrelated to the frontend and Pages deployments.
- **Still open:** broader cross-surface/device regression, remaining legacy parity gates and FM-01E closeout. Do not start FM-01F until FM-01E is closed or remaining items are explicitly deferred/accepted.
- **No scope expansion:** no runtime implementation or financial rules changed in PR #209; full Data Health payment/recurring checks remain deferred until canonical dependent modules exist.

## PR #210–#211 merge reconciliation — 25 December 2026

- PR #210 (`docs: reconcile PR #208 and #209 merge status`) merged into `staging-next`; merge commit `197be075924e3ebf49c968b3064c50999054f41b`.
- PR #211 (`test: cover Lending account detail integration`) merged into `staging-next`; final test head `1a3bb18cb6f7a23e5a40d22acddcd6f75d7f1511`; merge commit `fe92180d20f65f285d99e28402fb12cda5f09a88`.
- PR #211 adds test-only Account Details coverage: linked interest remains in ordinary linked transactions exactly once; Lending principal lent/repaid appears in the separate principal history. No runtime code, financial calculations/rules, schema, persisted data, Worker, D1, OAuth, Drive, production config or production `main` changes.
- The initial test failed because the matcher did not account for the date/type text in the same rendered span. The assertion was corrected to identify the span containing the linked-interest description and assert exactly one match. Exact final-head GitHub Actions run `51780914039` passed TypeScript, ESLint, unit tests and production build.
- Exact final PR-head Pages previews deployed successfully: Next `https://30f9f78f.mymoney-next-staging.pages.dev`; legacy `https://414fad2a.mymoney-staging.pages.dev`. The merge-commit Pages deployments are separately running; do not report them complete until verified.
- PR #210 and #211 target `staging-next` only. Production remains untouched. FM-01E remains In Progress; full cross-surface/device regression and other previously tracked closeout gates remain open; FM-01F remains gated.


## PR #212 merge and post-merge staging reconciliation — 25 December 2026

PR #212 (documentation reconciliation for PRs #210 and #211) was merged into `staging-next` at merge commit `6af80c7458622bac478ce30d44e20a457a2ed56d`; its final PR head was `61e2feef3cd2c38ea561065b60a183165ca67fff`. GitHub confirms that `staging-next` points to the merge commit.

Both post-merge Pages deployments for the exact merge commit completed successfully: Next staging `https://b790aae0.mymoney-next-staging.pages.dev` (deployment `b790aae0-f24e-4fca-b810-ace41e2bef9f`) and legacy staging `https://0af9596d.mymoney-staging.pages.dev` (deployment `0af9596d-099f-45b9-a0e4-24fa86556f60`). Cloudflare reports successful queued, initialize, clone, build and deploy stages for both projects. These are isolated staging deployments, not production releases. No GitHub Actions run was associated with the merge commit; do not describe an Actions run as passed for this docs-only merge.

PR #212 changed documentation only (seven files); no runtime implementation, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changed. This reconciliation supersedes any earlier note that the merge-commit Pages deployments were still running. FM-01E remains **In Progress**; remaining cross-surface/device regression and accepted/deferred closeout gates remain to be addressed. FM-01F remains gated. Production remains untouched.


## PR #211 post-merge deployment reconciliation — 25 December 2026

The earlier PR #210–#211 checkpoint said the PR #211 merge-commit Pages deployments were still running. That status is superseded: the exact PR #211 merge commit `fe92180d20f65f285d99e28402fb12cda5f09a88` completed successful isolated Pages deployments to Next staging `https://df74b0c2.mymoney-next-staging.pages.dev` (deployment `df74b0c2-4cc2-4b73-be56-6b825a92deb9`) and legacy staging `https://57be7e42.mymoney-staging.pages.dev` (deployment `57be7e42-b943-42a2-aa31-ad185097919a`). No production deployment occurred.

## PR #213 merge reconciliation — 25 December 2026

PR #213 (`docs: reconcile PR #212 merge and staging deployments`) was merged into `staging-next` at `76a60357bf5c192b639f22982062e81835665b65`; its final PR head was `7b86ea616c806f74f9c9619d7d5f76f9c5de7a72`. It reconciled seven documents to record PR #212's merge and exact merge-commit staging deployment results. PR #213 was documentation-only. Its exact-head previews succeeded at Next `https://cc0a0ba6.mymoney-next-staging.pages.dev` and legacy `https://759c25d1.mymoney-staging.pages.dev`; the exact merge commit then deployed successfully to Next `https://f23ab291.mymoney-next-staging.pages.dev` (deployment `f23ab291-502b-4a9e-9639-f2c0b9e9c9ed`) and legacy `https://6aed4070.mymoney-staging.pages.dev` (deployment `6aed4070-55ee-4669-9a8d-3729876d56dc`). Production remains untouched.

## PR #214 — FM-01E-12 Lending Activity filter regression — 25 December 2026

PR #214 adds one synthetic rendered-workspace regression test for Lending principal Activity search, Lending category filtering, inclusive custom date-range filtering, and maximum-amount filtering. It complements the existing FM-01E-10 coverage for Lending type/account/minimum-amount filters and the FM-01E-11 Account Details integration test. The Activity projection already implemented these filter predicates; this slice adds missing integration coverage only. Exact PR head `714f2b5ceb48e3a03fd7df125147aa1c303b3326` passed GitHub Actions run `51784690403` (TypeScript typecheck, ESLint, unit tests, production build and lockfile review upload). Exact-head Pages deployments succeeded: Next `https://e5493d6d.mymoney-next-staging.pages.dev` (deployment `e5493d6d-cd70-48ae-9e66-2a2bce3051ee`) and legacy `https://f7864eaa.mymoney-staging.pages.dev` (deployment `f7864eaa-a37c-4a97-996b-11d454ad636d`). User staging/device acceptance remains pending; PR #214 is open and unmerged. No runtime code, financial calculation/rule, schema, persisted record, Worker, D1, OAuth, Drive, production configuration or production `main` changed. FM-01E remains **In Progress**; FM-01F remains gated.


## Selected Activity enhancement batch — 25 December 2026

| ID | Related feature | Enhancement | Scope / safeguards | Priority | Status |
|---|---|---|---|---|---|
| EN-FM01E-ACT-01 | FM-01E Activity & Transactions | Smart Activity filters and period insights | Quick date ranges; multiple categories; Cash Wallet vs bank/other-account source filter; amount-aware search; tappable Income/Expenses summary cards; prior-period comparisons. Existing financial calculations, transaction contracts, future-date exclusions and transfer treatment remain unchanged. UPI/card-specific filters are not offered until the data model can distinguish them. | P2 | CI passed on feature head `5b6cbad` (258 tests); exact-head staging preview deployed; user acceptance pending |


## Transaction entry convenience — 25 December 2026

| ID | Enhancement | Scope / safeguards | Status |
|---|---|---|---|
| EN-FM01E-TXN-02 | Remember last-used transaction entry preferences | Reuse the last successfully saved payment mode and a compatible source account for the next Add transaction form during the current workspace session. Cash remains Cash Wallet-only; Account mode excludes Cash Wallet; invalid/stale remembered accounts fall back to a valid source. No schema or financial-rule changes. | Merged to staging-next; user-accepted; post-merge deployment succeeded |

| EN-FM01E-TXN-03 | Duplicate transaction into a fresh draft | Copy supported transaction details into a new unsaved form, use today's date, validate source compatibility, and save through existing balance safeguards. Never mutate the original; linked/system-managed or incomplete records are not duplicable. | Merged to staging-next; user-accepted; exact-head CI/staging passed |

## Transaction duplicate warning — 25 December 2026

| ID | Enhancement | Scope / safeguards | Status |
|---|---|---|---|
| EN-FM01E-TXN-04 | Warn on likely duplicate transaction entry | Before saving, compare ordinary records by transaction type, amount, date, source/destination accounts, payment mode and normalized description. Show a non-blocking warning with the matching record; allow an explicit Save anyway. Editing excludes the current record, linked/system-managed records are ignored, and changing draft details clears the warning. No automatic deletion, record mutation, schema change or financial-rule change. | Merged to staging-next; user-accepted; CI and exact-head staging passed |


## Consolidated Activity productivity backlog — 25 December 2026

| ID | Enhancement | Scope / guardrails | Status |
|---|---|---|---|
| EN-FM01E-ACT-05 | Recent Activity search reuse | Keep up to five recent search terms for the current workspace session; selecting a term reapplies the existing search. No account data or search history is persisted. | Merged to staging-next after CI, exact-head staging and user acceptance |
| EN-FM01E-ACT-06 | Bulk transaction management | Select visible ordinary Income/Expense/Investment records; apply category only when selected records share one kind; export selected records as CSV; bulk delete only after explicit confirmation. Linked/system-managed, Lending principal and unsupported historical records are excluded. Transfers may be exported or deleted after confirmation, but cannot receive category changes. Uses existing store audit history. | Merged to staging-next after CI, exact-head staging and user acceptance |
| EN-FM01E-ACT-07 | Richer transaction detail disclosure | Expand ordinary transaction details to include type, date, amount, category, account, destination, payment mode and notes. No record changes. | Merged to staging-next after CI, exact-head staging and user acceptance |
| EN-FM01E-TXN-05 | Split expenses | Optional allocations stored on one parent expense; validate 2+ positive category amounts sum exactly to the payment; one account-balance posting; preserve on edit/duplicate; show in Activity and CSV; protect bulk category edits. Budget/report allocation aggregation remains a downstream FM-01F/FM-01I integration. | Merged to staging-next; exact-head CI, staging and iPhone acceptance passed. Cross-surface lifecycle regression is being added in PR #233 |
| EN-FM01F-REC-01 | Recurring recognition | Suggest likely recurring patterns only after FM-01F templates are canonical; user confirmation required and no automatic duplicate creation. | Deferred until FM-01F |
| EN-FM01E-INS-01 | Merchant/spending insights and category suggestions | Requires reliable merchant/source metadata and explainable suggestion rules; do not infer merchant identity from arbitrary descriptions. | Deferred for data-quality/design review |

PR #229 and PR #230 are merged and user-accepted; their earlier pending statuses are superseded. FM-01E remains In Progress.


Split-expense implementation is in PR #232. It does not change the balance engine or make split entry mandatory.

PR #232 category UX refinement: grouped expense categories and two practical additions (Household Supplies; Vehicle Maintenance & Parking), while retaining existing labels. Split allocation rows require unique categories and show exact remaining balance. No category is inferred from the first selection; users choose only categories represented on the receipt.

## PR #232 delivery checkpoint — 26 December 2026

Optional split expense allocations are merged to `staging-next` (merge commit `14992d67c3fa1b55e24417e33e3bce87645a6076`). Exact-head GitHub Actions run `51890294680` passed; the exact PR-head Pages preview was reviewed and accepted on iPhone. The merge-commit Pages deployment `https://8eab1e2c.mymoney-next-staging.pages.dev` completed successfully. This closes EN-FM01E-TXN-05 implementation delivery; allocation aggregation in Budgets/Reports remains deferred to FM-01F/FM-01I.

PR #233 adds synthetic cross-surface regression coverage for split edit/duplicate preservation, Activity and Account Details disclosure, and one-time parent balance posting. It is test-only unless the tests expose a defect. FM-01E remains In Progress; FM-01F remains gated.

## FM-01E-14 — dated balance differential matrix (26 December 2026)

A synthetic, test-only oracle matrix compares every account-balance breakdown component against the independent D1 legacy reference across 15 effective dates and both a bank account and a Cash Wallet. The fixture covers ordinary income/expense/investment, both transfer directions, Cash opening-date and explicit historical include/exclude treatment, account-funded Pool movements, account-funded and Pool-funded Lending, principal repayments, non-balance-affecting loans, dated and undated records, future events, and Cash adjustments. No runtime code or financial rule changes. Exact-head CI, isolated Pages preview and user device acceptance remain required; FM-01E remains In Progress.


**Approved exceptions retained:** this matrix compares the independent D1 oracle only for scenarios where exact legacy equality is the contract. The DEC-054 atomic treatment of pre-opening Cash transfers and PR #198 Cash Wallet-funded Lending Pool contribution debit/credit are intentionally covered by their dedicated tests and are not redefined by this matrix.


## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.


## FM-01F Goals v2 and Budget v2 sequence — 26 December 2026

A `Prioritised` item is explicitly selected by the user as the next module after the current active module is accepted; it is not active work yet.

| ID | Related feature | Enhancement idea | Rationale / expected value | Priority | Status |
|---|---|---|---|---|---|
| EN-FM01F-GOALS-01 | FM-01F Goals | Add a dated goal activity ledger with manual contributions, withdrawals and adjustments, optional links to existing Activity transactions, transaction-link lifecycle safeguards, accurate monthly-plan comparisons and date-based completion projections. | Makes progress explainable and auditable, handles contributions between plan dates correctly, and closes the gap between a single manually edited saved total and leading goal-tracking apps. Preserve tracking-only behaviour; no duplicate transactions or account balance effects. | P1 | Accepted by user on 26 Dec 2026; exact-head CI and isolated staging deployment passed |
| EN-FM01F-BUDGETS-01 | FM-01F Budgets | Budgets v2: monthly spending pace and clearly labelled month-end estimate; prior-month actual comparison; consolidated threshold alerts; category-level comparisons and Activity drill-down; review-before-copy flow. Preserve accepted baseline calculations, split-expense allocation, threshold, edit/delete and non-overwriting copy semantics. | Turns the accepted limit tracker into a practical monthly spending-control experience without automatic money movement or changes to financial rules. | P1 | **Completed** — staging acceptance, dark-mode/category-selector follow-ups, documentation and automated verification passed; PR #238 remains open pending explicit merge authorization |


| EN-FM01F-PAYMENTS-DARK-01 | FM-01F Payments & Recurring | Improve dark-mode contrast and surfaces across one-time payments and recurring reminders, including forms, tabs, record/status states and notices. | Makes the existing planning workspace legible and usable in dark appearance without changing payment/recurring behaviour. | P1 | **In Progress** — implementation and automated verification passed; isolated staging preview deployed; user iPhone acceptance pending |

### Sequence update — 26 December 2026
Goals v2 is accepted. **EN-FM01F-BUDGETS-01 is now the active enhancement milestone**; discover and agree its scope before implementation. The original Budget baseline remains accepted. Payments & Recurring and Calendar remain parked until Budgets v2 acceptance.


### Budgets v2 implementation checkpoint — 26 December 2026

User approved the five-part scope after the audit. Implementation adds a four-part monthly summary, average daily spending pace, a clearly labelled month-end estimate for the current month only, previous-month recorded-expense comparison, consolidated attention for 80%/100%/>100% statuses, category-level month comparison, and a review preview before copying only missing prior-month budgets. Forecasts are estimates only; no transactions, account balances or financial rules are changed. Split allocations remain category-specific and overall totals count the parent expense once. Original Budget baseline remains accepted. Payments & Recurring and Calendar remain parked. PR #238 is open/draft/unmerged; exact-head CI and isolated staging deployment are pending.


Exact code head `86ebe1a2bc366213752d894b9aaff067b438b24a` successfully built and deployed to isolated Next staging preview https://7d7a6271.mymoney-next-staging.pages.dev. Cloudflare's `npm run build` completed TypeScript and Vite production build. GitHub Actions and combined commit status currently show no exact-head run/check; ESLint and Vitest remain pending verification. User iPhone acceptance is not yet requested; do not mark Budgets v2 accepted.


### Budgets v2 user staging acceptance — 26 December 2026
User completed the short iPhone staging checklist and replied **Passed**. Device acceptance is recorded. Automated unit-test and lint verification for the exact current head is still outstanding, so EN-FM01F-BUDGETS-01 remains In Progress pending that verification and documentation reconciliation. PR #238 remains draft/open/unmerged; no merge authorization was given.


### Budgets v2 dark-mode acceptance — 26 December 2026
The Budgets v2 dark-mode contrast/surface pass was deployed to the isolated staging preview and the user replied **Passed** after iPhone testing. Acceptance covers the Budgets workspace surfaces, text contrast, forms/fields, navigation, drill-down and status states in dark appearance. Goals and Payments & Recurring dark-mode work remain explicitly deferred to their respective module phases; no calculations or financial rules were changed. This is device acceptance only, not merge authorization. PR #238 remains draft/open/unmerged; production remains untouched.


### Budgets v2 — full legacy category selector and final verification (26 December 2026)

The Add/Edit Budget category selector now uses the complete shared legacy expense-category catalogue (21 expense categories), while retaining the Overall monthly budget option and any additional categories already present in saved budgets or Expense records. This avoids a reduced two-item selector and prevents a second, hard-coded category catalogue from drifting from Transactions. A regression test verifies the complete catalogue and the dropdown's overall-budget default. The selector fix was deployed on exact code head `dc65e68ccab92efe3637aa9fcfffccbc2e1dd24e` to isolated Pages preview https://1899f7e1.mymoney-next-staging.pages.dev; user iPhone acceptance: **PASSED**.

The final automated verification run for test-fix head `e0bb03a4407dee1234d152360f285457453dffb4` passed TypeScript typecheck, ESLint (0 errors; 5 existing warnings), all 327 tests across 33 files, and the production build. The test-only follow-up aligns regression coverage with the accepted review-before-copy flow; no runtime or financial behaviour changed. Budgets v2, including the dark-mode and full-category-selector follow-ups, is accepted. PR #238 remains draft/open/unmerged pending explicit user merge authorization; production remains untouched.


### Budgets v2 closeout and next module — 26 December 2026

Budgets v2 is **closed and accepted**. User iPhone acceptance covers the core experience, dark-mode correction and full legacy expense-category selector. Exact code/test head `e0bb03a4407dee1234d152360f285457453dffb4` passed GitHub Actions run `51931147077` (TypeScript, ESLint, 327 tests across 33 files, production build); the final documentation head `ab03c35bb1663fc254e036042984cd0fdfa40c92` also passed GitHub Actions run `51931291616` and its exact-head isolated Pages build/deployment at https://13f95d6a.mymoney-next-staging.pages.dev succeeded. No runtime code or financial rules changed in the documentation closeout. **Next active module: Goals dark-mode follow-up only.** Payments & Recurring dark mode remains deferred until Goals work is accepted; Calendar remains parked. PR #238 stays draft/open/unmerged pending explicit “Merge”; production remains untouched.


## Payments & Recurring dark-mode follow-up — 26 December 2026

Goals dark-mode follow-up was deployed to isolated staging preview `https://59c622d8.mymoney-next-staging.pages.dev`; user iPhone acceptance: **Passed**. Goals dark mode is accepted and closed. The next scoped task is **Payments & Recurring dark mode only**; Calendar remains parked. The Payments workspace now has a dedicated `.payments-workspace` scope and dark-theme styling for cards/panels, labels, fields, placeholders, focus states, tabs, secondary/action controls, record dividers, status badges, errors and notices. A UI regression test covers both tabs in dark theme and verifies opening a recurring reminder form does not mutate the transaction ledger. No payment, recurring, transaction, account-balance or financial rules were changed.

Current code/test head `58a61701fb6719c224b74b4e4c5abba0b8593f03` passed GitHub Actions run `51932267663`: TypeScript, ESLint (0 errors; 5 existing warnings), 329 tests across 34 files and production build. Exact-head isolated Pages preview deployment `06094f09-488a-4f50-99ee-b26076a1ad0b` completed successfully at https://06094f09.mymoney-next-staging.pages.dev. User iPhone acceptance for Payments & Recurring dark mode is pending. PR #238 remains draft/open/unmerged; production remains untouched.


## Active corrective scope — recurring schedule projection (26 December 2026)

This is a missing/incomplete agreed workflow, not an optional enhancement. The **Generate next 12 months** batch action is being replaced with read-only, on-demand projection from recurring templates into the selected Calendar month and forecast horizon. Persisted payment/partial/missed occurrence history overrides projected placeholders; the Recurring screen focuses on templates and meaningful history. No transactions or balances are changed by projection. Exact-head regression, staging deployment and user acceptance remain pending.


### Verification checkpoint — recurring projection correction (26 December 2026)

- Code/test head: `1e767b3ddc4aed19ca441c4dc063890bfe6cc53a`.
- GitHub Actions run `51933519179` passed TypeScript, ESLint (0 errors; 5 existing warnings), 332 tests across 34 files, and the production build.
- Exact-head isolated Next Pages preview deployed successfully: https://a945daa7.mymoney-next-staging.pages.dev. Use `?testData=1` for the isolated synthetic workspace.
- The separate Cloudflare Worker build check failed and explicitly reports **Not deployed**. No Worker deployment or Worker/D1/configuration change was made; this frontend-only correction does not depend on that build.
- User iPhone acceptance for the recurring projection correction remains pending. Do not mark Payments & Recurring complete or merge PR #238 until acceptance and explicit merge authorization.


### Monthly duration boundary correction — 26 December 2026

A user staging test found that a monthly recurring template with an end condition of 3 months projected 4 calendar entries. Root cause: the duration end date was calculated at start date + N months and included that boundary date, making the starting month plus N additional months inclusive. Corrected the monthly duration boundary to start date + (N - 1) months, so the start occurrence counts as month 1. Added regression assertions for exact 2-month and 3-month occurrence counts. Weekly, quarterly and yearly count-based duration rules are unchanged. Pending automated verification and user staging retest.


### Monthly recurring duration boundary — accepted (26 December 2026)

- Monthly count-based duration now treats the start occurrence as month 1: a 3-month end condition produces exactly 3 calendar-month occurrences, not 4. The inclusive end boundary is calculated from start date + (N - 1) months.
- Regression assertions cover exact 2-month and 3-month occurrence counts. Weekly, quarterly and yearly count-based duration semantics remain unchanged.
- Exact code head `7db46b49cfe1683c42e6e48ea0fb5bc42ccd5955` passed GitHub Actions run `51934249803` (Frontend Next verification).
- User iPhone staging acceptance: **PASSED**. This closes the recurring projection correction acceptance; it is not merge authorization.
- PR #238 remains draft/open/unmerged against `staging-next`. Production `main`, Worker, D1, OAuth, Drive, configuration and real financial data remain untouched.


## FM-01G Next modernisation checkpoint — 26 December 2026

The initial source audit compared the staging Next workspace with the legacy main/index.html lending helpers and the approved DEC-020 contract. It confirmed that the legacy flow already has flexible borrower-initiated repayments, simple monthly interest, a ±5-day anniversary match (including the first-of-month special window), month-end clamping, manual half-month month counts, stored interest-due snapshots, actual receipts, unpaid carry-forward and advance-credit offsets. The Next workspace had only a simplified calendar-month ±5-day matcher and per-repayment interest-due storage; it did not expose the complete interest position or advance credit in its overview.

PR #239 begins the correction with a pure canonical interest module and regression tests, wired into the Next workspace. This does not alter DEC-020 semantics or any Account/Cash/Pool posting. It is an implementation checkpoint only: CI, isolated preview and user acceptance are still required. Borrower statements and Pool movement edit/delete remain subsequent FM-01G slices. Original-principal editing remains separately approval-gated under EN-P4-01.


### FM-01G borrower statement parity — 26 December 2026
- [x] Audit legacy borrower statement CSV/PDF builders against the Next workspace.
- [x] Record phase 1 interest-position and repayment calculation device acceptance on PR #239.
- [x] Add shared detailed borrower statement model, spreadsheet-safe CSV and paginated PDF builder to PR #239.
- [ ] Run exact-head CI and isolated staging preview for the statement slice.
- [ ] Obtain user iPhone acceptance for borrower CSV/PDF output.
- [ ] Continue with Pool movement lifecycle corrections, rollback/audit and reconciliation safeguards.


### FM-01G Pool lifecycle phase 3 — 26 December 2026
- [x] Add edit/delete for manual Pool funding and adjustments using existing audit snapshots.
- [x] Preserve source-account funding validation and prevent manual Pool decreases/reversals from making the Pool negative.
- [x] Add date-specific reconciliation using the calculated Pool projection as of the selected date; reconciliation remains informational.
- [x] Add regression for create/update/delete audit snapshots on funding and adjustments.
- [x] Verify exact-head TypeScript, ESLint, unit tests and production build; all passed on PR #241 head `071cccfdeed65b47f6897a63c59457ee29f4dfd8`.
- [x] Verify isolated staging preview for implementation/test head `81c76b2af6077e1f74b304c245af46428a3a6e28`: `https://58409d11.mymoney-next-staging.pages.dev/?testData=1`.
- [x] Obtain user iPhone acceptance on 26 December 2026.
- [ ] Complete remaining integration/rollback safeguards and verify Pool opening-balance lifecycle.
\n\n### FM-01G borrower-first workflow — PR #241 (26 December 2026)\n- [x] Group repeat loans under a borrower using normalized name and phone; preserve distinct loan histories.\n- [x] Show borrower-level outstanding and pending interest, borrower count and principal recovery rate.\n- [x] Use borrower identity consistently for individual statement exports.\n- [x] Add optional, explicitly applied elapsed-month suggestion outside the anniversary window.\n- [x] Preview interest due separately from interest actually received.\n- [x] Add editable 25%, 50% and full-principal shortcuts.\n- [x] Add unit tests for identity matching and elapsed-month suggestions.\n- [ ] Exact-head CI, staging preview, iPhone and dark-mode acceptance.\n- [ ] Consider optional due dates/reminders, receipt attachments and deliberate forgiveness only after separate privacy, notification, audit and accounting design.\n

### FM-01G repayment experience refinement — PR #241 follow-up (26 December 2026)
- [x] Add explicit Principal only / Interest only / Both repayment modes without changing posting rules.
- [x] Add live principal, interest, total-received and remaining-principal review.
- [x] Remove elapsed-month requirement for interest-only repayments.
- [x] Replace generic repayment validation with specific, actionable messages.
- [x] Move historical balance treatment into collapsed Advanced options.
- [x] Add mobile and dark-mode styling and focused regression tests.
- [ ] Verify exact-head CI and isolated staging preview.
- [x] User reported device acceptance for the repayment UX refinement (26 December 2026).
- [ ] Next borrower workflow batch: activity timeline, safe correction/reversal design, loan closure confirmation and recovery analytics. Any reversal must preserve audit history and never silently rewrite historical interest.


### FM-01G borrower activity and settlement clarity — PR #241 follow-up
- [x] Add collapsed chronological loan activity timeline with running principal balance.
- [x] Show principal and interest components separately for each repayment event.
- [x] Distinguish principal recovered from fully settled when interest remains pending.
- [x] Preserve repayment edit/delete actions from the timeline.
- [ ] Verify exact-head CI, Worker build and isolated staging preview.
- [ ] Obtain iPhone acceptance for timeline ordering, running balances and pending-interest settlement status.
- [ ] Keep forgiveness/write-off/settlement of unpaid interest deferred pending explicit financial-rule approval.

- [x] Exact-head CI (TypeScript, ESLint, unit tests and production build) passed for `f25a76df`.
- [x] Isolated Cloudflare Pages preview deployed successfully.
- [x] User passed iPhone acceptance for timeline ordering, running balances and pending-interest settlement status (26 December 2026).


### FM-01G Pool review clarity — PR #241 follow-up
The Lending Pool workspace now presents the opening baseline in activity, groups movements into dated checkpoints with end-of-day calculated balances, and labels reconciliation variance as matched/surplus/shortfall. This is a read-only presentation improvement; reconciliation remains a snapshot and never posts an adjustment. Exact-head CI, preview and user acceptance are required before merge.

- **Acceptance update (26 Dec 2026):** User passed the Lending Pool activity and reconciliation clarity staging test on iPhone. Keep PR #241 unmerged until the user explicitly says “Merge”.


### FM-01G Pool opening-baseline correction safety — PR #241 follow-up
Opening baseline replacement is now reviewable: the user sees current and proposed Pool balances and receives an explicit confirmation before replacing an existing baseline. The confirmation warns that historical reconciliation snapshots retain their originally recorded figures and are not recalculated. Cancel leaves the current baseline unchanged. This remains a single-baseline model, not a new baseline history ledger. Await exact-head CI, preview and device acceptance.


### Lending Pool CSV usability correction — PR #241 follow-up
Corrected signed numeric export handling (negative outflows were being escaped as text), added chronological ordering and canonical end-of-day balances, separated principal/interest repayment amounts, and split reconciliation counted/calculated/variance fields. Exact-head CI run `51974342190` passed TypeScript, ESLint, unit tests and production build; isolated preview deployed at `https://bfeaca07.mymoney-next-staging.pages.dev/?testData=1`. Await user iPhone acceptance.


### Lending Pool opening balance cumulative semantics — PR #241 follow-up
The opening amount is now an additive seed effective from its selected date. All dated Pool movement records (funding, principal lent/repaid, interest received and adjustments) continue contributing to the cumulative balance, including records dated before the seed date. This fixes the reported ₹20,000 Add funds + ₹15,000 opening amount case (expected ₹35,000). Historical records and reconciliation snapshots are not rewritten. Await exact-head CI, preview and iPhone acceptance.


### FM-01G remaining P0 parity — guarded loan deletion
Borrower grouping, optional elapsed-month guidance, repayment preview, concise borrower analytics and editable repayment shortcuts were implemented in PR #241 and accepted on staging. Guarded loan deletion is the remaining P0 parity item: deletion is restricted to loans without repayments or linked transaction records, with an impact preview and audit-backed mutation. Implementation is in progress on `feat/fm01g-guarded-loan-deletion`; CI, preview and device acceptance are pending. Optional reminders/due dates, transaction linking beyond existing contracts, forgiveness/write-off and receipt attachments remain deferred pending separate design and approval.



### FM-01G consolidated borrower statement balance correction — 26 December 2026
The All Borrowers ledger now maintains a separate running principal balance per canonical borrower identity (name + normalized phone), rather than incorrectly combining balances across different borrowers. The borrower CSV includes an explicit Borrower column, and the PDF activity rows identify the borrower. Repeat loans for the same borrower remain grouped together. No lending records, interest rules, account postings or Pool rules are changed. Regression coverage added; exact-head CI and staging preview pending. Stacked on PR #242; do not merge without explicit approval.


### FM-01G Pool deletion guard — 26 December 2026
Close a deletion-safety gap where pre-opening-date Pool movements could be excluded from the negative-balance check despite contributing to the additive Pool projection. The guard now evaluates the post-delete balance for every dated movement and fails closed when the projection is unavailable. Regression coverage added; CI and staging acceptance pending.


### FM-01G reconciliation and merge status — 26 December 2026
PR #242 and PR #243 are merged into `staging-next`. PR #243 was reconciled on top of the PR #242 target state, retaining the guarded loan-deletion domain/UI behaviour while applying borrower-specific consolidated statement balances, borrower identification in CSV/PDF exports, and the additive Pool movement deletion guard. The reconciled feature tree is identical to the exact-head tree that passed TypeScript, ESLint, unit tests and production build on `21008a0720c769f7993847fdca802c4f17842cef`; the user had already accepted the feature on iPhone staging. The Pages preview for reconciliation commit `0ec818c0c234d7b0b5d66081d896588e29ea478f` completed successfully at `https://a94dad19.mymoney-staging.pages.dev`. The post-merge `staging-next` Pages deployment for `9120bc05dbb547784380ceab5c5a9ab793a18423` was queued at the time of this update. A Cloudflare Worker build for the earlier feature head reported Failed / Not deployed; no Worker deployment occurred and no backend or Worker code was changed by this batch. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched. FM-01G remains In Progress; do not mark the module complete until the remaining roadmap and integration/release checks are reviewed.


### UI — Budgets, Goals and Payments & Recurring dark appearance

- **Scope:** Complete token-based dark appearance across planning cards, nested panels, summaries, budget insights/copy preview, goal plan/activity/history surfaces, recurring/payment forms, tabs, inputs, helper copy, status chips, secondary buttons and keyboard focus.
- **Implementation:** Shared-shell overrides in `frontend-next/src/styles.css` load after workspace-local planning styles to prevent later generic CSS from leaving hard-coded light surfaces or low-contrast copy.
- **Boundaries:** Visual-only. No changes to budget calculations, dated goal ledger semantics, transaction linking, recurring schedule generation, payment posting, account balances or data persistence.
- **Status:** Implemented on an isolated feature branch; automated checks and iPhone staging acceptance pending.


## FM-01G audit disposition — 26 December 2026

The original FM-01G P0 parity findings have been delivered on staging-next through PRs #241–#243, following the canonical interest/Pool foundation in PR #239. Borrower grouping and analytics, guided repayments, guarded loan deletion, borrower-specific consolidated statements and the additive Pool movement deletion guard are implemented and user-accepted on staging. Exact-head/reconciled CI and isolated Pages deployment evidence is recorded in `FM-01G_LENDING_LEGACY_AND_MARKET_AUDIT.md` and `FM-01_PR_HISTORY_AUDIT.md`.

Optional market-benchmark ideas remain **Deferred**, not active commitments: expected-return dates/reminders, expanded transaction linking, forgiveness/write-off, receipt attachments, borrower-facing share text, alternative interest conventions and multi-currency. No optional item is needed to close the approved staging-scope P0 audit. Overall FM-01G remains In Progress until a separately authorised production release and post-release verification.


### FM-01J Data Health and local restore review clarification — 27 December 2026
The initial iPhone review exposed a discoverability gap: the full synthetic dataset loader was only on More, and Data Health hid categories with zero findings. Keep all Data Health categories visible and surface the staging-only dataset loader directly in that workspace. Settings local restore is file-picker based; clearly explain that the validation preview appears only after selecting a compatible JSON file and that no in-app backup list exists. Included in the same consolidated PR #260; verify the refreshed preview before user acceptance.


## FM-01K next implementation slice — sync barrier and write-lock gap

The staging sync runtime now has a tested exclusive-operation barrier, but it does not stop local writes from all modules. Treat this as a foundation only, not as import readiness. Next work must add a single shared write gate covering every financial mutation path and visibly block editing while held; only then may the coordinator be wired to Settings. Synthetic end-to-end recovery coverage remains required. Real-data import stays disabled.

## FM-01K shared write gate — 28 December 2026

The exclusive workspace write gate now guards shared financial persistence, local restore/reset and remote hydration, with a visible app-wide read-only notice. It is still only a primitive: do not expose it or wire personal import until the orchestration layer acquires it before the sync barrier, captures checkpoint/revision under both locks, and retains both on ambiguous outcomes. Synthetic tests cover the guarded paths.

## FM-01K import orchestration — 28 December 2026

A standard adapter now composes the shared write lock and sync barrier in the required order and retains both on ambiguous outcomes. It is not wired to the legacy dry-run screen. The outstanding safety gap is startup discovery of unresolved durable import journals and re-acquisition of both barriers after reload; until then, no import action or personal-data path may be enabled.

## FM-01K startup recovery barrier — 28 December 2026

App startup now enumerates the durable import journal before authenticated workspace sync. Any non-terminal record or journal-storage failure re-establishes the shared write lock and sync block; the lock is released only after a clean scan and successful sync resume. A scoped trusted hydration bypass exists only for an already-running sync drain that the barrier is waiting to settle. A reviewed recovery UI is still missing, so the legacy screen remains dry-run-only and personal-data import stays disabled.

## FM-01K recovery evidence — 28 December 2026

Durable import journals now retain immutable pre-import collection revisions, and a read-only parser can reconstruct a detached workspace snapshot from a validated local checkpoint. The remaining recovery work is a source-file re-selection and exact candidate/request reconstruction preview. Until that exists and is tested across restart/interruption, all unresolved journals stay blocked and personal-data import remains disabled.

## FM-01K interrupted-import recovery preview — 28 December 2026

Settings now supports a read-only recovery preview for an already-submitted import: reselect the exact source, verify source/checkpoint fingerprints, rebuild the exact request hash, then check idempotency and remote read-back through the coordinator without resubmitting. Prepared and manual-recovery states remain blocked. Remaining work is full synthetic staging E2E across reload and all terminal/ambiguous server outcomes. New personal-data import submission stays disabled.

## FM-01K synthetic restart/recovery E2E — 28 December 2026

The client-side recovery protocol now has a deterministic end-to-end restart test: committed-after-lost-response recovers without a duplicate mutation, while an inconclusive not-found result stays blocked after reload. This is in-memory synthetic coverage, not live Worker/D1 verification. A disposable backend integration environment and separate approval remain outstanding; personal-data import submission is still disabled.

## FM-01K Worker/D1-compatible integration — 28 December 2026

The actual Worker route and mutation/idempotency/read/audit functions now have integration coverage using all seven migrations on an isolated in-memory SQLite database. It verifies commit-after-lost-response recovery, read-back, one audit event, idempotent replay and distinct non-terminal lookup states. This does not deploy or touch D1. New personal-data import submission remains disabled.

## EN-SYNC-01 — Granular workspace conflict reconciliation

| ID | Related feature | Enhancement idea | Rationale / expected value | Priority | Status |
|---|---|---|---|---|---|
| EN-SYNC-01 | FM-01K authenticated workspace sync | Compare device and server snapshots, automatically combine non-overlapping changes, and let the user resolve conflicting records/fields individually with a final review before applying. Preserve both original snapshots until validated persistence and server read-back succeed. | Avoids forcing an all-device/all-server choice and reduces the risk of losing valid financial changes on either side. Includes explicit handling for additions, deletions, linked records, and first-sync comparisons without a common base. | P1 | In progress |

Design: `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md`. Implementation and verification are not yet complete.


## EN-SYNC-01 status reconciliation — 29 December 2026

EN-SYNC-01's earlier “In progress” status above is a historical snapshot. The granular conflict-resolution implementation was merged in PR #346 and the runtime correction in PR #347; PR #348 subsequently cleaned Settings and clarified backup semantics. The user has instructed that further sync development be paused because the current implementation is working as expected and nearly complete. Accordingly, do not treat this backlog item as an invitation to continue implementation, add features, or refactor. Keep the current implementation as the baseline and reopen only for a confirmed defect or data-safety issue. Deployment evidence and any remaining device-level runtime acceptance evidence remain distinct.
