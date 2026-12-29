# Development instructions for My Money

## Repository entry point

For a new AI agent or human contributor with no chat history, start here. Read this file, then follow the mandatory read order in `docs/FRONTEND_MODERNIZATION_PLAN.md` Section 0 before acting. The current active programme, live PR/branch state and next permitted step must be verified from GitHub; never infer them from a previous conversation.

Before planning or implementing product work, read **[docs/PRODUCT_ROADMAP.md](docs/PRODUCT_ROADMAP.md)**, **[docs/FEATURE_REGISTER.md](docs/FEATURE_REGISTER.md)** and **[docs/ENHANCEMENT_BACKLOG.md](docs/ENHANCEMENT_BACKLOG.md)**. Also read this file and the Decision Log when making or evaluating material product decisions. Together they are the durable source of truth for direction, status, agreed scope and future improvements.

## Current staging and production operating note (29 December 2026)

For current Pages/Worker/D1 identities, passkey provisioning, exact staging environment boundaries and remaining gates, read [docs/CURRENT_STAGING_OPERATIONS.md](docs/CURRENT_STAGING_OPERATIONS.md) and [docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md](docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md). Their dated addenda are the current operational supplements; older entries remain historical evidence.

- PR #347 is merged to `main` at `5e98818e166c56bae22afc6909a10bc2ee4b20bd`. Exact-head frontend CI passed and the production Pages deployment workflow completed successfully. This is not equivalent to complete user-device conflict/sync acceptance.
- PR #348 is the Settings cleanup and local export timestamp change, open against `main` while exact-head checks run. It does not change financial data, sync logic, server state, or Cloudflare configuration.
- Next local recovery is browser-local IndexedDB; JSON export is a portable local file. The displayed export timestamp records browser download initiation only. Neither is a cloud-backup timestamp; Google Drive backup is not connected to the current Next flow.
- Keep public previews synthetic-only. Do not infer full sync acceptance, real-data migration completion, or production cutover from CI or a successful deployment workflow. Preserve production and legacy resources unless the user separately approves a specific action.
## Mandatory rules

### Product preservation and modernisation rule (DEC-036)

- My Money Next is an evolution of the existing My Money product, not a replacement product with reduced scope. The current `main` application is the functional baseline; the new frontend is the UI, styling, architecture and experience modernisation.
- The primary goal is to improve visual design, usability, accessibility, responsiveness, navigation clarity and maintainability while preserving existing features, workflows, calculations, settings, edge cases, financial semantics, linked-record effects and data integrity.
- A language, framework, component model, state-management approach or data-structure change is an implementation choice only. It does not authorise dropping, simplifying, redefining or silently changing existing product behaviour.
- Before implementing a module, inspect the complete relevant behaviour in current `main`: entry points, forms, validation, handlers, calculations, selectors, permissions/guards, related modules, exports, settings, history/audit behaviour, assets and edge cases. Record source commit and relevant paths.
- Classify each discovered capability as **Preserve**, **Improve**, **New**, **Change (approval required)** or **Deferred (reason and revisit point required)**. A deferral is not a deletion and must remain visible in the parity register until resolved.
- For every existing feature, first document its current behaviour and acceptance scenarios; then identify safe improvements; design the upgraded UI; implement; compare old and new behaviour; test normal, edge, legacy and linked-record cases; and obtain user staging acceptance before merge approval.
- Any intentional behaviour, calculation, workflow, setting, data-model or compatibility change requires an explicit user decision recorded in the Decision Log before implementation. Never infer approval from a framework migration or a design preference.
- Data-model/schema changes require a field-by-field mapping, compatibility and migration/rollback plan, legacy-record handling, duplicate/omission analysis and tests. No destructive or lossy migration is permitted without explicit informed approval.
- New capabilities are tracked separately from parity work. They must not be used to justify skipping or replacing existing features.
- A module cannot be called feature-complete while a legacy capability is unclassified, silently omitted, or marked Deferred without a documented reason and accepted scope decision.


### Future conversational assistant compatibility (DEC-047)

- The zero-cost-first My Money conversational assistant is a deferred future initiative tracked as EN-FM-AI-01. Read docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md before proposing or starting that work.
- Do not interrupt or reorder the active My Money Next migration, staging-isolation, feature-parity or Dashboard priorities to build the assistant. Do not begin implementation until the readiness gates in the assistant roadmap are evidenced and the user separately approves the initiative.
- For each new or materially changed feature, document its assistant-relevant contract: purpose/navigation, entities and relationships, read/search operations, domain actions, validation, calculations, linked-record effects, audit requirements and known limitations. If an aspect is not yet defined or supported, mark it Not assessed or Unsupported/deferred and explain why. This is documentation preparedness only; it does not require assistant code, new APIs or extra infrastructure during the migration.
- When the assistant is eventually active, use an explicit, reviewed capability registry. New features do not gain assistant access or write permissions automatically.
- The zero-cost baseline must not require a paid AI API or new paid infrastructure. Any optional paid AI integration requires a separate user decision and cost controls.
- Every assistant-originated financial mutation must use the existing authoritative domain logic and require a complete review plus explicit confirmation of the exact operation before execution. No direct database writes, guessed entries or silent mutations.
- Keep assistant development and tests on isolated synthetic data. A mock-only Pages Preview is not evidence of backend, database, migration or production readiness.
### My Money Next modernisation safety rules (DEC-023)

- Read `docs/FRONTEND_MODERNIZATION_PLAN.md` before any work on the new frontend. Its Section 0 is the mandatory start-here and current-state protocol.
- FM-01A discovery, FM-01B Cloudflare inspection and FM-02 staging-isolation design are documented. The original FM-03 scaffold was mock-only. DEC-071 now separately authorises authenticated integration through the dedicated Next staging Pages/Worker/D1 resources only. PRs #278–#283 are merged to `staging-next`; migration 0007 is source-controlled but not applied to staging D1. Read the current staging operations and workspace-sync implementation documents before touching those resources. This does not authorise production Worker/D1 changes, real-data migration, OAuth/Google Drive backup, production deployment or cutover. PR #134's proposed legacy Worker Preview D1 change remains closed unmerged and is not implemented.
- PR #117 and PR #124 were closed unmerged on 23 December 2026. Their changes are not in `main`; PR #124's occurrence-management scope is deferred under DEC-024. Verify live PR state before relying on this note.
- PRs #134 and #136 were closed unmerged; their code is not in the staging baseline. PR #137 is the merged Dashboard refinement that superseded #136. See `docs/FM-01_PR_HISTORY_AUDIT.md` for the full PR #132–#151 ledger. The current `main` branch is the existing production line. Do not put modern frontend development on `main` or merge the new frontend into it during module development.
- `legacy-preserved-2026-12-23` is an immutable source snapshot of main at `ea9620092badf283cd3a29e5adaa54ef827ba202`. Never commit, merge, rebase or develop on it. It is not a backup of user data.
- The existing product roadmap sequence is paused while FM-01 is active. Preserve existing phase statuses, acceptance criteria, history and backlog. Do not resume or cancel legacy work without explicit user reprioritisation.
- New frontend work must live under `frontend-next/` and use a separate branch/build/deployment path. Do not write its build output into the current production root.
- Do not modify current production Cloudflare Pages/GitHub Pages settings, domains, build commands, environment variables, deployment triggers, Worker, D1, OAuth, Google Drive backup or production service-worker behaviour as part of frontend work.
- Use synthetic data and mock repositories by default. Never connect staging to production financial records, production write APIs or production backup credentials. If safe isolation cannot be proven, remain on mock data and report the blocker. The original FM-03 scaffold was strictly local/mock-only; later staging-only backend integration is authorised only within DEC-071 and its documented resource boundary.
- New staging must use a separately verified Cloudflare Pages project/configuration. Do not assume a branch preview is isolated merely because its URL differs. Verify build root, output directory, branch triggers, bindings and secrets before deploying. Public frontend previews remain synthetic-only. The stable staging origin may connect only to the dedicated Next staging Worker/D1 under DEC-071; never connect to production data or legacy services.
- The new PWA must own its staging-origin manifest/service worker. Do not register a production-scope service worker or share production cache/storage during staging. Same-origin cutover requires a separate service-worker/cache/storage migration and explicit approval.
- Module acceptance in staging is not production release approval. Never cut over, change the production URL, or merge the complete modern frontend into `main` without explicit approval for that specific action.
- Keep financial domain logic independent of React and browser/network code. Preserve existing financial semantics, IDs, rounding, history and linked-record effects.
- Do not claim branch protection, deployment isolation, test success, backup compatibility or cutover readiness unless verified from the relevant system.


- Follow the roadmap's current phase order and immediate next step. Do not jump to unrelated features or add scope without the user's explicit reprioritisation.
- Inspect current `main`, relevant code and open PRs before changing anything. Never assume an earlier chat summary describes current code exactly.
- Prefer focused PRs with one coherent purpose. Avoid unnecessary tabs, duplicate workflows and unrelated refactors.
- Preserve all existing financial data. Never clear localStorage/Safari website data, reset the app, silently migrate/delete/deduplicate records, or restore/overwrite a backup without explicit informed approval.
- Do not change Google Drive backup, OAuth, Worker, D1 or service-worker behaviour for unrelated work. The user has explicitly asked not to continue backup enhancements unless they ask.
- Keep financial concepts separate: transfers are not income/expenses; loan principal is not interest; lending principal is not income; investment contributions are not returns; future reminders are not transactions.
- Never infer actual bank/lender balances or actual loan principal/interest splits from estimates. Label projections clearly and let actual statement values take precedence.
- Ensure each financial event affects relevant balances and reports exactly once. Linked records must remain consistent after edit/delete.
- Keep iPhone Safari and Home Screen shortcut usability as a release requirement. Test responsive layout, modal scrolling, forms, navigation and text fit.
- Validate every inline JavaScript block for syntax before proposing a merge. Add scenario-based tests for calculations and edge cases.
- State what changed, what was tested, and what was not verified. Do not claim deployment unless confirmed.
- Create PRs for review. **Never merge without explicit user approval for that specific PR.**
- If a request conflicts with the roadmap or could cause data/balance ambiguity, explain and ask before proceeding.

## Feature status and completion governance

- The Feature Register is the status ledger. Every roadmap feature needs a stable ID, agreed core scope, acceptance criteria, status and implementation/test references.
- Use only: **Not started**, **In progress**, **Completed**, **Blocked**. Keep optional ideas in the Enhancement Backlog, not as unfinished requirements in a completed feature.
- A feature is **not Completed merely because its PR was approved or merged**. Mark it Completed only after its agreed core scope is implemented, scenario-tested, regression-checked, merged to `main`, and passed the post-merge verification review described below.
- An enhancement is **not Completed merely because its implementation is merged**. Mark its backlog status Implemented/Completed only after post-merge verification confirms the delivered behaviour. Use the status vocabulary already defined in the Backlog and keep its evidence current.
- Completion means the agreed scope works reliably; it does not mean the feature can never improve. Record optional improvements in the backlog with rationale, priority and dependencies.
- A backlog item does not block feature completion unless it reveals a defect, missing agreed core requirement, financial-accuracy/data-safety risk or failed acceptance criterion.
- Classify new ideas as (a) defect/core requirement, (b) backlog enhancement, or (c) explicitly approved roadmap change. Do not silently expand an active PR.
- Update the Feature Register after each relevant merge and after post-merge completion verification. Update the Roadmap when phase status, priority or direction changes. Update the Backlog as ideas are added, prioritised, implemented, verified, deferred or withdrawn.
- Do not mark historical features complete merely because they exist; verify scope and acceptance evidence first.
- A phase is complete only when all core features are Completed, calculations and regression tests pass, no critical/high defects remain, and documentation is current. Backlog-only enhancements do not block the phase gate.

## Required PR workflow

Follow these checkpoints in order. Do not force documentation updates during every development iteration.

1. **Development and iteration**
   - Implement and refine the agreed scope in the same PR where practical.
   - Run relevant automated checks as changes are made.
   - Documentation may remain pending while implementation is actively changing; do not create repeated documentation churn for every small iteration.
   - Keep a clear note of the feature/enhancement/decision IDs and likely documentation impact.

2. **Staging validation**
   - Once the implementation is ready, provide the user with a focused staging checklist.
   - Test the complete PR on staging, including relevant iPhone Safari and Home Screen shortcut scenarios.
   - Fix issues and repeat staging validation as needed. Documentation does not have to be finalized before this testing.

3. **Mandatory pre-merge documentation review**
   - After staging validation is accepted and before requesting merge approval, compare the final PR diff with the current versions of the project documents.
   - Update the relevant Feature Register, Enhancement Backlog, Product Roadmap, Decision Log, README and/or contributor instructions. Update only documents genuinely affected; do not mechanically touch every document.
   - Include the documentation changes in the same PR where practical. Do not require a separate documentation PR merely to complete the same feature's traceability.
   - If no documentation change is warranted, explicitly record **"No documentation update required"** in the PR with a brief rationale (for example, a narrowly scoped defect correction that changes no agreed scope, status, roadmap direction or material decision).
   - Documentation must be complete and reviewed before merge approval is requested. Do not mark the feature or enhancement Completed at this checkpoint.

4. **Final merge readiness**
   - Confirm staging approval, automated syntax/scenario/regression checks, mobile checks, data-safety review, final PR diff and required documentation are all satisfactory.
   - Explain any untested areas or known limitations.
   - Ask the user for explicit approval to merge that specific PR. Never infer approval from "proceed", staging approval or general agreement.

5. **Post-merge verification and completion**
   - After the user approves merge, verify the PR is actually merged and record the real merge commit.
   - Verify the production deployment for the merge commit; do not assume merge means deployment succeeded.
   - Perform the relevant post-merge production smoke/behaviour checks when feasible, and obtain the user's confirmation for any checks that require their device or real-world workflow.
   - Review the feature/enhancement acceptance criteria against the merged implementation and post-merge evidence. Check for regressions or outstanding critical/high issues.
   - Only after this review passes, update the Feature Register and/or Enhancement Backlog to **Completed** (or the appropriate completed/implemented status), with the merge reference and post-merge verification evidence. Update Roadmap phase status only when its exit criteria are also satisfied.
   - If deployment or post-merge verification fails or remains incomplete, keep the item **In progress** or mark it **Blocked** with the reason. Do not prematurely mark it Completed.
   - Post-merge tracking updates may be made in a small follow-up documentation PR when the final merge SHA or verification evidence was not available before the implementation PR merged.

## Change traceability and documentation maintenance

- Classify every new request or discovered issue before implementation: defect/data-safety blocker, agreed core requirement, backlog enhancement, or approved roadmap change.
- Give each accepted enhancement a stable `EN-...` ID in `docs/ENHANCEMENT_BACKLOG.md` before or alongside implementation. Include related feature, user value/rationale, priority, status, dependencies/risks and PR evidence when applicable.
- Record material product decisions, explicit scope changes, priority changes and rejected/deferred proposals in `docs/DECISION_LOG.md`. Include date, decision, rationale, affected IDs/documents and approval context. Do not record routine code details or private financial data.
- Every PR must use `.github/PULL_REQUEST_TEMPLATE.md`. Link its feature/enhancement/decision IDs and state changed files/systems, tests performed, tests not performed, data-safety impact, mobile verification and documentation status.
- Documentation timing is governed by the Required PR workflow above: defer final documentation edits during iterative development/staging; complete the documentation review before merge approval; record completion evidence after merge verification.
- After a merge, verify the merge commit and deployment separately. Update tracking with the actual result; never record a PR as merged based on approval or an open/closed state alone. Every PR that changes programme scope, status, decisions or implementation must be reflected in the PR history ledger, including closed-unmerged PRs and their superseding work.
- Before each new feature or documentation reconciliation, audit all relevant earlier merged, open and closed-unmerged PRs (including their changed files/diffs), identify superseded branches, reconcile their actual delivery/validation status against the documents, and update `docs/FM-01_PR_HISTORY_AUDIT.md`. At each phase exit, also review stale/conflicting work, deferred/rejected backlog items, completed-feature limitations and document consistency. Do not silently close, merge or discard old PRs; assess and ask for direction where needed.
- If a PR or prior implementation is found to conflict with current roadmap direction, flag it before building on it. Do not treat old open PRs as approved current scope.
- Keep the roadmap's immediate next steps and current tracking baseline synchronized with the Feature Register. The Feature Register is authoritative for feature status; the Roadmap is authoritative for sequence and direction.

## Continuity

At the start of each development session, read the product roadmap, Feature Register, Enhancement Backlog, this file and current open PRs. After implementation, report Feature ID, delivered scope, PR, validation, limitations and next task. After merge, complete the post-merge verification checkpoint before changing status to Completed. Keep the reusable development prompt aligned with these documents.


## New-agent stop conditions

Stop and ask the user rather than guessing if:
- the latest user instruction conflicts with a recorded decision or acceptance criterion;
- a required document, branch, PR, commit, deployment, API contract or hosting setting cannot be verified;
- a proposed action could touch production data, credentials, production Cloudflare configuration, production Worker/D1, OAuth, Google Drive backup, production service-worker scope or production URL; or could exceed the dedicated staging-only scope approved by DEC-071;
- staging isolation or test-data separation cannot be demonstrated;
- a closed PR is being considered for cherry-pick/reopen/reuse;
- a financial calculation, historical-data mapping, rounding rule or linked-record side effect is ambiguous;
- a release, merge, deployment, migration or cutover lacks explicit approval for that exact action.

When stopping, report the known facts, the unknowns, why they matter, and the single decision or evidence needed to proceed. Do not perform a "helpful" workaround that crosses the same boundary.


## Mandatory legacy parity inventory

Before implementing, simplifying, deferring or declaring any My Money Next module complete, read [Legacy Feature Parity Audit](docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md) alongside the current source on `main` and the module-specific implementation document. The audit is a baseline, not a substitute for rechecking current source and PR history.

For each capability, record Preserve / Improve / New / Change (requires explicit user approval) / Deferred (reason, dependency, revisit point and user acceptance). Test linked financial effects and cross-module invariants, not only the destination screen. In particular, do not treat transaction-only account balances as full parity; Lending, Lending Pool, historical Cash, recurring links, Data Health and backup/recovery have dependent behaviour. Do not silently change outgoing-balance restrictions, interest conventions, historical treatment, restore semantics or record deletion rules.

Update the parity audit or its successor, Feature Register, Product Roadmap, module implementation document, Decision Log when a decision is made, and Enhancement Backlog only for genuinely optional work. Keep the canonical feature IDs and approved sequence unchanged unless the user explicitly approves a roadmap change. A successful build or preview does not establish legacy parity.


## FM-01K reconciliation checkpoint — 27 December 2026

- PR #285 recovery-rotation and sync-conflict coverage is merged to `staging-next` (squash `4034f7cae500f1b06cdf5442e8b9a09e07cd06bc`).
- PR #292 financial projection and ambiguous-import recovery foundations are merged (squash `9bcc15f8485cd29fe60a5d410503277bcab3edb8`). The recovery classifier now keeps a missing idempotency lookup ambiguous; exact-head frontend and Worker CI passed.
- Original PR #284 diverged from current staging and was superseded by reconciled PR #293. PR #293 carries the atomic passkey enrolment/recovery implementation and synthetic rollback/rotation tests onto the latest staging head; it remains subject to exact-head Worker verification before merge.
- Legacy import remains disabled. No real financial data, production resources, or legacy resources have been changed. No importer, automatic retry, compensation, or live idempotency route has been activated.


## Current documentation and release checkpoint — 29 December 2026

This dated checkpoint supersedes older operational snapshots below; retain those entries as historical records. The current production source branch `main` is at `910be90f073b9edd752fcd7a4a3c622a6642169b` after PR #348. PR #346 (granular conflict-resolution implementation), #347 (runtime correction), and #348 (Settings and backup-clarity cleanup) are merged to main. The production Pages workflow for the PR #348 merge completed successfully; this is deployment evidence, not a substitute for user-device runtime acceptance.

The dedicated `staging-next` branch was at `baa1703ffd447af1fe49f3840d892ed5c8b522c8` during this audit. Its Markdown inventory contained 80 files versus 81 on main; `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md` was the identified missing file. Reconcile documentation through the established main-to-staging-next workflow; do not merge diverged branches blindly.

User direction on 29 December: pause further sync development because the current sync is working as expected and nearly complete. Do not add sync features or refactor working sync code. Reopen work only for a confirmed defect or data-safety issue. Keep runtime acceptance distinct from deployment evidence. Legacy V1 documentation remains historical/reference material and must not be deleted or mixed into current Next operating instructions. See `docs/CURRENT_STAGING_OPERATIONS.md` and `docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md` for the detailed checkpoint.
