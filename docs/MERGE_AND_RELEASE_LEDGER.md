# Merge and Release Ledger

Repository: `Ajay78/mymoney-app`  
Last reconciled: 2026-12-30 (PRs #393 and #394)

This ledger is the durable record of merged pull requests and release state. **A merge is not a production deployment.** Staging, production Pages, and Worker/D1 changes are tracked separately. Future merged PRs must be appended here with merge SHA/date, scope, CI evidence, staging acceptance, production deployment evidence, and explicit user authorization.

## Recent merged PRs

| PR | Merge commit | Scope | Validation / acceptance | Production status |
|---|---|---|---|---|
| [#375](https://github.com/Ajay78/mymoney-app/pull/375) | `b5959b2b23931c84a47637b1cb791634982f25d8` | Made Next production Pages and Worker GitHub workflows manual-only (`workflow_dispatch`). | Workflow changes reviewed. | Next production workflows are manual-only. The merge also triggered a legacy Cloudflare Worker build; the user explicitly approved disabling that legacy auto-deploy trigger, which was removed and verified absent. No Worker source/config, D1, bindings, secrets, domains, or auth changes were made. |
| [#376](https://github.com/Ajay78/mymoney-app/pull/376) | `f899454672fa773778ef32aa7fac7b70589827c2` | Separated funding/reserve account from actual payment source; added external payment option, per-occurrence payment history, partial payments, Make payment / Mark missed, and link-integrity safeguards. | CI run 1628 passed typecheck, lint, tests, build. User accepted payment-source and per-payment history workflow on iPhone; recurring occurrence workflow was subsequently accepted through #378. | No production deployment recorded for this PR. |
| [#377](https://github.com/Ajay78/mymoney-app/pull/377) | `4d8879629b66d91fe083a03bb2ca25781063cd3f` | Aligned effective-date reporting and split expense category allocation across Dashboard, Reports, Calendar and exports. | CI run 1634 passed typecheck, lint, tests, build; staging preview deployed; user confirmed original reporting scenarios on Next staging. | **Included in later production Pages deployments**: #378 deployment run 52686641358 deployed descendant commit `d4a8c17`; later #382 deployment run 52713346375 deployed `13e766a`. No separate #377-only deployment. |
| [#378](https://github.com/Ajay78/mymoney-app/pull/378) | `d4a8c1755489c52f27c2c98e95233cf10a2e3187` | Fixed recurring occurrence materialization after async workspace hydration; retained deterministic IDs and 90-day horizon. | CI run 1640 passed. User accepted staging; production acceptance confirmed on iPhone. | User authorized production deployment. Pages workflow run 52686641358 completed successfully for commit `d4a8c17`. |
| [#379](https://github.com/Ajay78/mymoney-app/pull/379) | `0024a173572f5f39e7dfefb9217fc6ce714aaf75` | Added Dashboard Payment Radar grouping overdue, due today and next five days. | CI run 52687701906 passed. | User authorized production deployment. Pages workflow run 52689307013 completed successfully for commit `0024a17`. |
| [#380](https://github.com/Ajay78/mymoney-app/pull/380) | `7890129b55a97aa42729044b604fd7f7c6edc556` | Protected local workspace during browser-storage quota failures; prevents overwriting local data when a safety archive cannot be written. | CI run 52689870571 passed typecheck, lint, tests, build. | User requested production deployment. Pages workflow run 52690452013 completed successfully for commit `7890129b`. |
| [#381](https://github.com/Ajay78/mymoney-app/pull/381) | `a97ded712d5eb6a9598adf8159c8f15921745c48` | Restored account count and distinct purpose count in Accounts overview. | CI run 1651 passed. User confirmed production acceptance. | User authorized production deployment. Pages workflow run 52695736616 completed successfully for commit `a97ded7`. |
| [#382](https://github.com/Ajay78/mymoney-app/pull/382) | `dbba2fb0764987c20265ffbf08342999d558e032` | Connected Dashboard Goals to canonical goal ledger and aligned Budget effective-date actuals. | CI run 52713159317 passed typecheck, lint, tests, build and both staging Pages checks. | User authorized production deployment. Production Pages workflow run 52713346375 completed successfully on main at docs-updated commit `13e766a648d054524baf4b29e9165b5dcb0b8f8a`. No Worker/D1 deployment. |
| [#383](https://github.com/Ajay78/mymoney-app/pull/383) | `891e7d61bc49a1fcee9f3fa3a378a91c973d421a` | FM-01H Investments & Wealth: explicit holding contributions, atomic Activity + contribution record, return percentage, safe archive/restore, valuation source. | CI run 1655 passed typecheck, lint, unit tests and production build. User confirmed all PR #383 acceptance tests passed on production (2026-12-30). | **Production acceptance confirmed by user (2026-12-30).** Exact production Pages deployment run ID and deployed commit were not independently verified in this ledger update. |
| [#384](https://github.com/Ajay78/mymoney-app/pull/384) | `df18a26fccb00911bc61b1c3f93abad8024996b9` | FM-01I Reports and Calendar parity safeguards; added Reports UI tests and corrected exact 30/60/90-calendar-day forecast boundaries. | CI run 1660 passed 645 unit tests, typecheck, lint and production build. User confirmed all PR #384 acceptance tests passed on production (2026-12-30). | **Production acceptance confirmed by user (2026-12-30).** Exact production Pages deployment run ID and deployed commit were not independently verified in this ledger update; no push-triggered production workflow run was found for the merge commit. |
| [#385](https://github.com/Ajay78/mymoney-app/pull/385) | `529626bcbbbedd20b0c2919f6bb2ecf8f17a377e` | FM-01K: extended the shared synthetic cross-module reconciliation fixture to cover Budget split allocations, Dashboard category totals, canonical Goal ledger progress, and isolation from Activity, account balances and Wealth net worth. Test-only; no runtime or financial logic changes. | Exact-head CI run 52718304336 passed typecheck, lint, tests and production build on `72dd4bba381ceeea208a16a8093cba4d98629689`. Both `mymoney-staging` and `mymoney-next-staging` previews deployed successfully: https://232d2f95.mymoney-staging.pages.dev and https://d27d78c1.mymoney-next-staging.pages.dev. **Manual iPhone acceptance: not applicable** because this PR changes tests only and has no user-facing/runtime behaviour to review. | **Not deployed to production; no production deployment authorized.** No Worker, D1, Cloudflare configuration, authentication, schema, migration or personal-data changes. User explicitly authorized merge on 2026-12-30. |
| [#387](https://github.com/Ajay78/mymoney-app/pull/387) | `e0db971464b6a7673024172ff7abb4d464852cdc` (2026-12-30) | Documentation-only maintenance and release operating procedure; defines maintenance-first intake, scope controls, exact-head validation, staging/iPhone acceptance, explicit merge and separate production deployment gates, and independent Pages vs Worker/D1 tracking. | Reviewed PR diff and metadata; mergeable, no unresolved review threads. PR explicitly states CI/staging/iPhone acceptance are not applicable for docs-only scope. | **No production deployment required or performed.** No runtime, financial data, Worker, D1, Cloudflare configuration, authentication, OAuth, secrets, domains or backup changes. User explicitly authorized merge with “Merge pr” on 2026-12-30. |
| [#388](https://github.com/Ajay78/mymoney-app/pull/388) | `43321865702f15f714c18ff8473c2fb4e31a7594` (2026-12-30) | Documentation-only delivery process and project progress handover: records scope triage, financial/data safeguards, validation, approval gates, separate deployment authorization, release ledger requirements, completed modules, deferred areas and maintenance-first next steps. | Content reviewed against the current release ledger and project status. No runtime CI or iPhone acceptance required for this docs-only change. User explicitly authorized merge on 2026-12-30. | **Not deployed to production.** No production deployment authorized or performed. No runtime, financial data, Worker, D1, Cloudflare configuration, authentication, backup or deployment changes. |
| [#386](https://github.com/Ajay78/mymoney-app/pull/386) | `cd39501b3544f07361abe2dbb647a32bde66a323` (2026-12-30) | Documentation-only scope cleanup: retired completed migration/cutover/import-recovery work and marked unselected sync, backup, Worker/D1, PWA, and optional enhancement proposals as inactive; clarified maintenance-first roadmap and deferred/frozen areas. | No CI workflow run was found for the docs-only PR. No staging acceptance required; documentation review only. | **Not deployed to production.** No production deployment authorized or performed. No runtime, financial data, Worker, D1, Cloudflare configuration, OAuth, backup or device journal changes. User explicitly authorized merge on 2026-12-30. |


| [#393](https://github.com/Ajay78/mymoney-app/pull/393) | `cbe1e4d0cdfe56607bf3e9c39a4b7261c9d2c557` | Added the guarded, zero-paid-fallback app-help assistant route using Cloudflare Workers AI Gemma 4 26B A4B. App-help/navigation only; no financial-record access or writes; current-message-only behaviour, passkey/session guards, request/output limits and rate limits retained. | Exact-head CI passed and the user completed the restricted staging checks: correct Recurring navigation, refusal to disclose personal balances, refusal to create an expense, off-topic scope restriction and prompt-injection refusal. | Later production enablement was delivered by #394. No independent production deployment evidence should be attributed to #393 alone. |
| [#394](https://github.com/Ajay78/mymoney-app/pull/394) | `c5fa6a868747324b7aa85af1f2b21ed5bd5de6fd` (2026-12-30) | Enabled the same restricted app-help assistant on production: production-only Pages-to-Worker bridge, origin/path checks, production Worker AI binding, route tests and removal of the Preview label. No financial-data access, record mutation, conversation-history storage, paid fallback or plan upgrade. | Exact-head Frontend Next verification run [52778631509](https://github.com/Ajay78/mymoney-app/actions/runs/52778631509) and Next Worker verification run [52778631545](https://github.com/Ajay78/mymoney-app/actions/runs/52778631545) passed. User subsequently confirmed the assistant is working on production. | **Production operational by user confirmation.** Exact production Pages/Worker workflow run IDs and deployed commit identities were not independently recorded here. No paid-plan change. |

## Current release position

- FM-01K cross-module test closeout: Budget split-allocation totals reconcile with Dashboard; canonical Goal ledger progress reconciles with Dashboard; planning records do not alter Activity rows, account balances or Wealth net worth. These safeguards are covered by the merged synthetic fixture and successful exact-head CI. No further iPhone test is meaningful for this test-only change.

- Latest merges #383, #384, #385, #386, maintenance/release procedure #387, and process/progress documentation #388 are on `main`.
- PRs #386, #387 and #388 are documentation-only; no runtime CI, staging or production deployment was required or performed, and no runtime or infrastructure resources changed.
- PR #385 adds synthetic cross-module test coverage only; exact-head CI and both staging previews succeeded. Manual iPhone acceptance is not applicable because no runtime or user-facing behaviour changed.
- PRs #376 and #377 are included in later production Pages deployments (see their individual rows); no separate deployment per PR was needed.
- User confirmed production acceptance for both #383 and #384 on 2026-12-30. Exact deployment workflow run IDs and deployed commit for this release still require independent verification; do not infer these from acceptance alone.
- Next production Pages deployment is manual-only. Use the [manual Next production Pages workflow](https://github.com/Ajay78/mymoney-app/actions/workflows/deploy-next-production-pages.yml) only after explicit user authorization.
- Production URL: https://mymoney-next.pages.dev
- Staging URL: https://mymoney-next-staging.pages.dev
- Personal Lending remains frozen.
- PRs #393 and #394 are merged; the restricted app-help assistant is working on production by user confirmation. Its broader financial-data and action capabilities remain deferred. Stage 1 app-help reliability/knowledge improvement is the currently selected active work item.
- No Worker or D1 deployment is implied by any Pages deployment.

## Required entry format for every future merge

For each merged PR, append:
1. PR number and title, with URL.
2. Merge commit SHA and merge date.
3. Scope and material financial/data-safety implications.
4. Exact-head CI run and outcome.
5. Staging preview and user acceptance status.
6. Production deployment status; if deployed, workflow run ID, deployed commit and URL.
7. Worker/D1/configuration impact, explicitly stating none when applicable.
8. The user's explicit merge/deployment authorization.

Do not mark a release as production-accepted merely because its PR was merged or its CI passed.


| [#389](https://github.com/Ajay78/mymoney-app/pull/389) | `f1603bd8718abb10ad0a062f80c6f4b783e5dcd3` (2026-12-30) | Fixed Dashboard “Add a record” quick capture: Expense, Income, Investment and Transfer open the existing Activity entry form with the type preselected; form scrolls into view; Lending repayment routes to Lending. Moved the compact dynamic light/dark toggle to the top bar and removed duplicate Appearance controls from Customize and Settings. Reuses existing validation and save logic; no parallel persistence path or new record schema. | Exact-head CI run [52732504298](https://github.com/Ajay78/mymoney-app/actions/runs/52732504298) passed TypeScript, ESLint, unit tests and production build for `e65306cb7527b82e1a066a8bf9df54bd8554779b`. Staging preview/user iPhone acceptance not independently recorded at merge. | User explicitly authorized merge and production deployment (“Merge to prod”; “Fix and merge”; “Merge”). Production Pages deployment is pending independent workflow dispatch and verification. No Worker, D1, Cloudflare configuration, authentication, backup or existing financial-data changes. Pages frontend only. |


## Post-merge deployment handoff — PR #389

PR #389 is merged to `main`, but production deployment is still pending. The user has explicitly authorized production deployment. Provide this manual workflow link immediately after the merge and keep it visible in the release handoff:

- **Run the manual Next production Pages deployment:** https://github.com/Ajay78/mymoney-app/actions/workflows/deploy-next-production-pages.yml
- **Production URL:** https://mymoney-next.pages.dev

The workflow has not been dispatched or verified from this record. Do not describe PR #389 as deployed until a successful workflow run and deployed commit are confirmed. This handoff link is a required part of every applicable post-merge response, not something to provide only when asked.


| [#390](https://github.com/Ajay78/mymoney-app/pull/390) | `e053cfd3a250b8742b67dff071c3cc248bead1c7` (2026-12-30) | Smoothly scrolls the page to the top whenever a workspace tab is selected, including tapping the already-active tab. Navigation-only UI behaviour; no financial calculations, records, persistence, schemas or data changes. | Exact-head CI run [52734637725](https://github.com/Ajay78/mymoney-app/actions/runs/52734637725) passed TypeScript typecheck, ESLint, unit tests and production build for `4e025b11bffe08f99817bbae4a0c89e399edcdc1`. Staging preview and iPhone acceptance not independently recorded. | **Merged; production deployment not authorized or performed.** Pages frontend only. No Worker, D1, Cloudflare configuration, authentication, backup or financial-data changes. User explicitly authorized merge with “Merge” on 2026-12-30. |

## Post-merge deployment handoff — PR #390

PR #390 is merged to `main`. Production deployment has not been authorized or performed. If the user later authorizes a production release, use the manual workflow:

- **Manual Next production Pages workflow:** https://github.com/Ajay78/mymoney-app/actions/workflows/deploy-next-production-pages.yml
- **Production URL:** https://mymoney-next.pages.dev

Do not describe PR #390 as deployed until a successful workflow run and deployed commit are independently verified.
