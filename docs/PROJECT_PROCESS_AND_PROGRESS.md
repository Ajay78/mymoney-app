# My Money — Delivery Process and Project Progress

**As of:** 30 December 2026 (updated after PR #394)  
**Repository:** `Ajay78/mymoney-app`  
**Operating mode:** Maintenance-first; user-directed changes only

This document is the working handover for future development sessions. It records both the agreed delivery process and the verified project position. The merge/release ledger remains the authoritative per-PR record: [Merge and Release Ledger](MERGE_AND_RELEASE_LEDGER.md).

## 1. Current project position

The major My Money Next modernisation programme and its cross-module closeout are complete. The legacy-to-Next data migration is confirmed complete by the user. There is no active migration, cutover, import-recovery or rollback workstream.

The project is now in **maintenance-first mode**. Do not create new feature work simply to keep development moving. Start work only when one of these triggers exists:

- A reproducible defect in the current app.
- A financial calculation, balance, posting or reporting accuracy problem.
- A concrete data-integrity or data-safety risk.
- A previously agreed requirement that is demonstrably missing.
- An improvement the user explicitly selects.

If none applies, the correct status is **no implementation work currently queued**. Continue using the app and capture concrete issues as they arise.

## 2. Delivery process

### Step 1 — Establish the request and scope

1. Restate the reported problem or selected improvement in observable terms.
2. Check the current `main` code, this document, the product roadmap, enhancement backlog, relevant design notes and open PRs.
3. Classify the work as defect, financial/data-safety correction, missing agreed requirement, or user-selected enhancement.
4. Keep the change as narrow as possible while fixing the underlying cause.
5. If the requested change would alter established financial semantics, data behaviour, authentication, backup, infrastructure or a frozen/deferred area, stop and obtain explicit approval before implementation.

### Step 2 — Protect the product and data

- Preserve existing features, legacy data, linked records, calculations and accepted workflows unless the user explicitly approves a change.
- Never silently delete, merge, relabel, backfill, overwrite or recreate financial records.
- Keep one financial event to one financial effect; prevent double-counting and unintended balance movements.
- Distinguish actual transactions from plans, reminders, forecasts and estimates.
- For recurring payments, do not assume the assigned funding/reserve account is the actual payment source. Record the real source separately.
- Historical lending records remain in borrower history and principal calculations but must not affect current bank, Cash Wallet or Lending Pool balances.
- Do not use live market data as a dependency for investment records or calculations.
- Keep the experience mobile-first for iPhone Safari and the Home Screen PWA.

### Step 3 — Implement in a coherent batch

- Prefer one focused implementation PR for a related batch over a series of micro-PRs.
- Include the relevant regression tests and update affected documentation in the same batch.
- Avoid docs-only churn unless documentation is materially incorrect, misleading or needed for handover.
- Do not reopen accepted modules for broad redesign or optional polish without a concrete issue or explicit selection.
- Do not modify Cloudflare configuration, Worker code/deployment, D1, bindings, secrets, domains, OAuth, Google auth/Drive backup or production settings without explicit approval for that specific change.

### Step 4 — Validate the exact change

For code changes, report evidence from the exact PR head:

1. TypeScript/typecheck.
2. ESLint.
3. Relevant unit and regression tests.
4. Production build.
5. Staging/preview deployment where applicable.
6. iPhone acceptance for material user-facing behaviour.

Use focused tests for the affected financial paths and cross-module effects. Do not claim a check passed unless its run/result is verified. For documentation-only changes, review the rendered content and links; runtime CI or device acceptance may not be relevant.

### Step 5 — Review and merge

- Summarise the scope, changed files, financial/data implications, validation evidence, staging URL and outstanding limitations.
- Wait for the user's explicit **“Merge”** approval. Words such as “Proceed” or general acknowledgement are not merge approval.
- Never merge solely because CI passed or staging looks good.
- Reconcile the PR against earlier PRs and current documentation before merging.

### Step 6 — Treat deployment as a separate decision

- A merge to `main` is not a production deployment.
- Production Pages deployment requires separate, explicit user authorization.
- Worker and D1 deployment/configuration are separate again and require explicit authorization.
- Use the manual Next production Pages workflow only after approval: [Deploy Next production Pages](https://github.com/Ajay78/mymoney-app/actions/workflows/deploy-next-production-pages.yml).
- After any authorized deployment, verify the workflow run, deployed commit and production URL. Then perform the agreed post-deployment checks.
- Never infer production deployment from a PR merge, a staging preview, or user acceptance alone.

### Step 7 — Maintain the release record

For every merged PR, update [MERGE_AND_RELEASE_LEDGER.md](MERGE_AND_RELEASE_LEDGER.md) with:

- PR number/title and URL.
- Merge commit SHA and date.
- Scope and material financial/data-safety implications.
- Exact-head CI run and result.
- Staging preview and user acceptance status (or why not applicable).
- Production deployment status, workflow run ID, deployed commit and URL, if applicable.
- Worker/D1/configuration impact, explicitly recording none when applicable.
- Explicit user merge and deployment authorization.

Keep staging, production Pages, and Worker/D1 status separate. If evidence is unknown, record it as unknown rather than filling the gap with an assumption.

## 3. Progress snapshot — 30 December 2026

### Completed and accepted product areas

| Area | Current status |
|---|---|
| Dashboard | Production accepted |
| Activity | Production accepted |
| Accounts | Production accepted |
| Payments & Recurring | Production accepted |
| Personal Lending | Accepted; frozen against further development |
| Loans & Liabilities | Core workspace implemented and accepted |
| Budget | Core functionality implemented; cross-module reconciliation coverage merged |
| Goals | Canonical manual goal ledger and dashboard progress implemented; cross-module reconciliation coverage merged |
| Investments & Wealth (FM-01H) | PR #383 merged; user confirmed production acceptance |
| Reports & Analytics (FM-01I) | PR #384 merged; user confirmed production acceptance |
| Calendar & Forecast | Boundary/parity safeguards included in #384; user confirmed production acceptance |
| FM-01K cross-module closeout | Complete; shared synthetic reconciliation tests merged in #385 |

The module statuses above describe product implementation and user acceptance. They do not, by themselves, prove the exact production deployment commit.

### Recent integration and documentation milestones

- **PR #385 — FM-01K cross-module reconciliation tests:** merged as `529626bcbbbedd20b0c2919f6bb2ecf8f17a377e`. Exact-head CI run [52718304336](https://github.com/Ajay78/mymoney-app/actions/runs/52718304336) passed typecheck, lint, tests and production build. Both staging previews succeeded: [mymoney-staging preview](https://232d2f95.mymoney-staging.pages.dev) and [mymoney-next-staging preview](https://d27d78c1.mymoney-next-staging.pages.dev). Test-only change; manual iPhone acceptance was not applicable. No production, Worker or D1 deployment.
- **PR #386 — roadmap cleanup:** merged as `cd39501b3544f07361abe2dbb647a32bde66a323`. Documentation-only. It records migration as complete, retires obsolete migration/recovery proposals as historical, and establishes maintenance-first scope. No runtime or infrastructure change and no production deployment.
- **FM-01K closeout record:** release ledger updated in commit `9603ae40e540f9ba91521e9a036209931927190e` to record test-only acceptance and closeout.

### Production and staging evidence boundaries

- The user confirmed production acceptance of PRs #383 and #384 on 30 December 2026.
- The exact production Pages workflow run IDs and deployed commits for #383 and #384 were not independently verified in the release ledger at the last review. Do not infer those details from the acceptance report.
- PR #385 and #386 were not deployed to production.
- The Next production Pages workflow is manual-only. Production deployment remains a separate, approval-gated action.
- No Worker or D1 deployment is implied by any Pages deployment.


## 3A. AI assistant — active app-help reliability milestone

The restricted app-help assistant is now working on production, as confirmed by the user on 30 December 2026. PR #393 introduced the guarded app-help route; PR #394 enabled the same restricted capability through the production Pages/Worker integration. The assistant remains limited to My Money app help and navigation: it has no financial-record access and cannot create or modify records. Its existing authentication, same-origin checks, rate limits, message/output caps and no-history behaviour remain in force. There is no paid model fallback or plan upgrade.

The newly selected active improvement is **Stage 1: smarter app assistance**. Audit the actual production assistant implementation and current app source, build a source-backed help/navigation inventory for all modules, correct stale or inaccurate answers, and add focused safety/navigation regression tests. Validate on staging and iPhone before requesting merge approval. Do not add screen context, financial-data access, conversation-history storage, tool execution or write capability in this stage. The detailed sequence and later-stage approval gates are in [AI Assistant Development Workflow & Project Progress](AI_ASSISTANT_DEVELOPMENT_WORKFLOW.md).

The prior statement that the conversational assistant is deferred is superseded only for this restricted app-help Stage 1. Later financial-data and action capabilities remain deferred and require separate approval.

## 4. Deferred, frozen and closed areas

| Area | Direction |
|---|---|
| Legacy-to-Next migration | Complete; closed. Reopen only for a specific reported data discrepancy or explicit request. |
| FM-01J Data Health / Audit / Settings | Deferred; do not restart without explicit reprioritisation. |
| Personal Lending redesign/enhancements | Frozen. |
| Granular sync conflict redesign and additional sync work | Inactive; preserve current working implementation and reopen only for a confirmed defect/data-safety issue. |
| New Google OAuth / Drive backup integration | Not approved active work. |
| Additional Worker/D1/backend expansion | Not approved active work. |
| New PWA/offline scope | Not approved active work. |
| AI assistant — app-help Stage 1 | Active, user-selected improvement; production app-help is operational. Broader financial-data and action capabilities remain deferred. |
| Optional market-benchmark features and broad redesign | Deferred unless explicitly selected. |

These statuses do not authorize removal of existing functionality or changes to infrastructure.

## 5. Immediate next step

The user has selected one active improvement: complete the Stage 1 AI app-help baseline audit and knowledge/reliability pass described in [AI Assistant Development Workflow & Project Progress](AI_ASSISTANT_DEVELOPMENT_WORKFLOW.md). Keep it app-help-only and staging-first. After that milestone, return to maintenance triage unless the user selects another improvement.

**Production remains unchanged unless the user separately authorizes a production deployment.** This document itself is documentation-only and does not authorize deployment, Worker/D1 changes, data mutation or new feature scope.


## 6A. Mandatory post-merge deployment handoff

**Immediately after every PR merge, provide the user with the relevant manual deployment workflow link in the same response.** Do not wait for the user to ask for it.

For the current Next production Pages release, the handoff link is:

- **Manual production deployment:** https://github.com/Ajay78/mymoney-app/actions/workflows/deploy-next-production-pages.yml
- **Production site:** https://mymoney-next.pages.dev

The handoff must clearly distinguish:
1. PR merged to `main`.
2. Manual workflow available and awaiting user action/authorization, if not yet dispatched.
3. Workflow run status and deployed commit, only after independently verified.
4. Production URL and post-deployment verification, only after deployment succeeds.

Do not dispatch a production workflow merely because a PR was merged. The user must have separately authorized production deployment. If that authorization already exists, provide the manual workflow link anyway and proceed only through an available, approved deployment mechanism. Never imply that sharing the link means deployment occurred.

This is a required communication step as well as a documentation requirement. Record the workflow URL in the release ledger entry for each applicable merged release.
