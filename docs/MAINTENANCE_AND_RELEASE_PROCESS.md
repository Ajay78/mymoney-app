# My Money — Maintenance and Release Operating Process

**Status:** Active operating procedure  
**Last reviewed:** 30 December 2026  
**Applies to:** My Money Next, its GitHub repository, staging Pages, production Pages, and any separately managed Worker/D1 resources.

This procedure governs work after the legacy-to-Next migration and FM-01K test closeout. The product is in maintenance-first, user-directed improvement mode. A merged change is not automatically a production release.

## 1. Operating principles

1. **Protect the financial record.** Preserve existing transactions, balances, account links, lending history, recurring occurrences, goal ledgers, investment records, and other established financial behaviour.
2. **Maintenance first.** Start work for a reproducible defect, financial-accuracy issue, data-safety/security issue, missing previously agreed requirement, or an improvement the user explicitly selects.
3. **No backlog-driven development.** Historical proposals and deferred work are not authorization. Do not start optional polish, broad redesigns, new platform work, or new integrations merely because they appear in old documents.
4. **Staging first.** Validate changes in the appropriate staging environment before considering production.
5. **Separate approvals.** Approval to investigate or implement is not approval to merge. Approval to merge is not approval to deploy. Approval to deploy the web app is not approval to change Worker, D1, Cloudflare configuration, authentication, OAuth, secrets, domains, or backup infrastructure.
6. **No assumptions from short replies.** Interpret “proceed” in the context of the immediately proposed action. If it could mean either merge or production deployment, ask one direct clarification before taking the consequential action.

## 2. Work intake and scope

Before changing code:

- Read this procedure, the Product Roadmap, Enhancement Backlog, and Merge and Release Ledger.
- Inspect current main, open pull requests, relevant issues, and the current deployed/staging state where relevant.
- Identify the concrete user-reported symptom or explicitly selected improvement.
- State the affected module, expected behaviour, financial invariants, data risks, and the smallest coherent scope.
- Check whether an existing accepted feature or frozen/deferred area would be affected.
- Prefer one coherent implementation PR for a related batch; avoid repeated micro-PRs and documentation-only churn unless documentation itself is the requested deliverable.

Do not reopen migration, import-journal recovery, cutover, terminal-fence, or rollback projects unless the user reports a specific data discrepancy or explicitly requests that work.

## 3. Implementation and validation

For an approved implementation:

1. Work on a dedicated branch from the current main; do not make unreviewed changes directly on main.
2. Keep changes within the agreed scope. Do not silently change financial formulas, data models, persistence, schemas, integrations, or infrastructure.
3. Add or update focused tests for the affected behaviour and relevant cross-module financial invariants.
4. Run the repository's required exact-head checks: typecheck, lint, unit tests, and production build. Report the actual run and outcome; never infer success from a different commit.
5. Deploy a branch preview to the relevant staging Pages project when the change has a user-facing or runtime effect. Verify the preview commit and deployment result.
6. Perform browser and iPhone/Home Screen acceptance for meaningful user-facing changes. A test-only or documentation-only change does not require a manual iPhone pass; state that it is not applicable.
7. Resolve failures and regressions before requesting merge approval.

For financial changes, explicitly verify that unrelated records and balances are not changed, and that linked records, effective dates, split allocations, and no-double-counting rules remain correct.

## 4. Pull request and merge gate

The PR must describe:

- User need and scope.
- Files/modules changed.
- Financial/data-safety invariants and explicit non-goals.
- Tests and exact CI run/commit.
- Staging preview URL and source commit, when applicable.
- User acceptance status, or why manual acceptance is not applicable.
- Any known limitation or deferred follow-up.

Do not merge until the user explicitly approves the merge (for example, “Merge”). Before merging, re-check that the PR is open, mergeable, based on the reviewed head SHA, and has the required validation. If the head changed after review, revalidate the new head.

After merge:

- Record the PR number/title, merge commit SHA/date, scope, CI evidence, staging acceptance, production status, explicit user approval, and safety boundaries in the Merge and Release Ledger.
- Verify the resulting main commit and ensure the ledger is current.
- Do not describe a merge as a deployment.

## 5. Production deployment gate

Production deployment is a separate, opt-in action.

Before deploying:

1. Obtain explicit user authorization to deploy the current reviewed build to production. A prior merge approval, general “proceed”, staging acceptance, or user acceptance of an already deployed build is not blanket authorization for a new deployment.
2. Confirm the exact main commit intended for deployment and that it contains the reviewed/merged changes.
3. Confirm the correct manual production Pages workflow and target. Do not use a staging workflow or legacy GitHub Pages/Worker route as a substitute.
4. Do not modify Worker/D1, Cloudflare settings, bindings, secrets, domains, authentication, OAuth, or backup configuration unless the user separately approves that specific change.
5. Trigger only the explicitly authorized deployment.

After the workflow completes:

- Verify the workflow conclusion, deployed commit SHA, and production URL.
- Perform a concise production smoke check for the changed area and critical app entry points, without creating, editing, or deleting real financial records unless the user explicitly requests a safe test and its cleanup.
- Record the workflow run ID, deployed commit, result, production smoke-check status, and any limitations in the release ledger.
- If deployment fails or the deployed commit is uncertain, report that clearly; do not claim success or silently retry a different commit.

## 6. Environment and infrastructure boundaries

Track these independently:

- **GitHub main:** source merge state.
- **Staging Pages:** preview/build state and source commit.
- **Production Pages:** deployment run, deployed commit, and smoke-check state.
- **Worker and D1:** separate services and deployment/configuration state.

A Pages deployment does not prove Worker or D1 deployment. A successful PR preview does not prove production deployment. A merge does not prove any deployment. Never change production or infrastructure settings to resolve a staging issue without explicit approval.

## 7. Current operating posture

As of 30 December 2026:

- Legacy-to-Next migration is complete, per user confirmation.
- FM-01K Budget/Goals cross-module reconciliation test closeout is complete.
- FM-01J Data Health/Audit/Settings remains deferred.
- Personal Lending remains frozen.
- Completed and accepted modules are closed to routine redesign.
- Maintenance-first, user-directed improvements are the active mode.
- No production deployment is authorized by this document.

## 8. Completion checklist

A work item is complete only when its applicable gates are evidenced:

- [ ] Scope and financial/data-safety invariants agreed.
- [ ] Implementation and focused tests complete.
- [ ] Exact-head CI checks passed.
- [ ] Staging preview verified for runtime/UI changes.
- [ ] iPhone acceptance recorded for meaningful UI changes, or marked not applicable.
- [ ] Explicit merge approval received and merge verified.
- [ ] Release ledger updated.
- [ ] Production deployment separately authorized, executed, verified, and recorded—or explicitly left undeployed.
- [ ] Worker/D1/infrastructure state reported separately when relevant.
