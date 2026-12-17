# Development instructions for My Money

Before planning or implementing product work, read **[docs/PRODUCT_ROADMAP.md](docs/PRODUCT_ROADMAP.md)**, **[docs/FEATURE_REGISTER.md](docs/FEATURE_REGISTER.md)** and **[docs/ENHANCEMENT_BACKLOG.md](docs/ENHANCEMENT_BACKLOG.md)**. Together they are the durable source of truth for direction, status, agreed scope and future improvements.

## Mandatory rules

- Follow the roadmap's phase order. The immediate priority is Phase 1: financial accuracy and integrity. Do not jump to unrelated features or add scope without the user's explicit reprioritisation.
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
- Mark a feature **Completed** only when its agreed core scope is implemented, scenario-tested, regression-checked and merged to `main`. An open PR or branch is not completion.
- Completion means the agreed scope works reliably; it does not mean the feature can never improve. Record optional improvements in the backlog with rationale, priority and dependencies.
- A backlog item does not block completion unless it reveals a defect, missing agreed core requirement, financial-accuracy/data-safety risk or failed acceptance criterion.
- Classify new ideas as (a) defect/core requirement, (b) backlog enhancement, or (c) explicitly approved roadmap change. Do not silently expand an active PR.
- Update the Feature Register after each relevant merge. Update the Roadmap when phase status, priority or direction changes. Update the Backlog as ideas are added, prioritised, implemented or withdrawn.
- Do not mark historical features complete merely because they exist; verify scope and acceptance evidence first.
- A phase is complete only when all core features are Completed, calculations and regression tests pass, no critical/high defects remain, and documentation is current. Backlog-only enhancements do not block the phase gate.

## Continuity

At the start of each development session, read all three product documents and inspect current `main` plus open PRs. After implementation, report Feature ID, delivered scope, PR, validation, limitations and next task. After merge, verify it, update tracking documents and give a practical test checklist. Keep the reusable development prompt aligned with these documents.


## Change traceability and documentation maintenance

- Classify every new request or discovered issue before implementation: defect/data-safety blocker, agreed core requirement, backlog enhancement, or approved roadmap change.
- Give each accepted enhancement a stable `EN-...` ID in `docs/ENHANCEMENT_BACKLOG.md` before or alongside implementation. Include related feature, user value/rationale, priority, status, dependencies/risks and PR evidence when applicable.
- Record material product decisions, explicit scope changes, priority changes and rejected/deferred proposals in `docs/DECISION_LOG.md`. Include date, decision, rationale, affected IDs/documents and approval context. Do not record routine code details or private financial data.
- Every PR must use `.github/PULL_REQUEST_TEMPLATE.md`. Link its feature/enhancement/decision IDs and state changed files/systems, tests performed, tests not performed, data-safety impact, mobile verification and docs updated.
- Before opening a PR, check whether roadmap, register, backlog, decision log, README or this file needs an update. Update all affected documents in the same PR where practical; do not update unrelated documents mechanically.
- After a merge, verify the merge commit and update tracking with the actual result. Never record a PR as merged based on approval or an open/closed state alone.
- At each phase exit, review all open PRs (including old branches), stale or conflicting work, deferred/rejected backlog items, completed-feature limitations and document consistency. Do not silently close, merge or discard old PRs; assess and ask for direction where needed.
- If a PR or prior implementation is found to conflict with current roadmap direction, flag it before building on it. Do not treat old open PRs as approved current scope.
- Keep the roadmap's immediate next steps and current tracking baseline synchronized with the Feature Register. The Feature Register is authoritative for feature status; the Roadmap is authoritative for sequence and direction.
