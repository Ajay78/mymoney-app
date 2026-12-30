# My Money — AI Assistant Development Workflow & Project Progress

**Updated:** 30 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Current mode:** Maintenance-led development; AI app-help Stage 2 screen-aware assistance is in implementation.

This is the concise handover for the current assistant milestone and overall project position. The per-PR release record remains in [Merge and Release Ledger](MERGE_AND_RELEASE_LEDGER.md). General delivery controls remain in [Project Process and Progress](PROJECT_PROCESS_AND_PROGRESS.md) and [Maintenance and Release Process](MAINTENANCE_AND_RELEASE_PROCESS.md).

## 1. Current assistant status

**Status: Production operational — user confirmed**

The restricted My Money app-help assistant is working in production, as confirmed by the user on 30 December 2026.

| Milestone | Delivery | Status |
|---|---|---|
| PR #393 | Introduced the guarded app-help assistant route using Cloudflare Workers AI Gemma 4 26B A4B; staging-tested the restricted behaviour. | Merged to `main` |
| PR #394 | Added the production-only Pages-to-Worker bridge, production Worker AI binding and production route tests; removed the Preview label. | Merged to `main` |
| Production enablement | Production Pages and Worker integration deployed; user confirmed the assistant works on production. | Operational by user confirmation |

- PR #393 merge/base milestone: `cbe1e4d0cdfe56607bf3e9c39a4b7261c9d2c557`.
- PR #394 merge commit: `c5fa6a868747324b7aa85af1f2b21ed5bd5de6fd`.
- PRs: [#393](https://github.com/Ajay78/mymoney-app/pull/393) · [#394](https://github.com/Ajay78/mymoney-app/pull/394).
- Model: `@cf/google/gemma-4-26b-a4b-it`.
- Endpoint: `/api/assistant/chat`.

The production operation is user-confirmed. Exact production workflow run IDs and deployed commit identities were not independently captured in this handover; do not invent them.

### Current capability and guardrails

The assistant is app-help/navigation only. It can explain My Money features and guide users through documented app workflows. Its initial restrictions remain:

- No access to balances, accounts, transactions, borrower records, investments or other personal financial records.
- No create, edit, delete, import, restore or other financial-record mutation.
- No conversation-history persistence; only the current message is used.
- Message limit 800 characters; response limit 160 tokens.
- Existing passkey/session and same-origin protections remain required.
- Existing rate limits: 200 requests/day per owner and 8 requests/minute per IP.
- No paid model/provider fallback, paid plan upgrade or new paid AI dependency.
- No staging-to-production data connection.

Navigation answers must reflect the real current app. There is no bottom-navigation **Transactions** tab; Payments and Recurring are reached through **More**, with recurring reminders under **More → Recurring**.

## 2. Stage 1 — knowledge expansion merged; runtime acceptance pending

**Baseline audit and implementation:** Completed; canonical source-backed knowledge and focused regression tests merged in PR #396 at `d6f6e86`. The staging runtime acceptance for the updated knowledge remains outstanding, so Stage 1 is not marked fully exited until that review is completed.

### Response-quality follow-up

A focused follow-up implements the agreed answer standard:

1. Answer directly before explaining a limitation.
2. Distinguish verified app behaviour, information in the current message, and unavailable live records.
3. Never claim memory of earlier conversations or present a remembered/assumed figure as live app data.
4. For personal record counts and totals, do not guess; explain the access boundary and give the exact in-app route.
5. Use exact UI labels, concise mobile-friendly steps, and one focused clarification only when needed.

For example, an account-count question must not produce an invented count or claim to inspect the account list. It should explain that live records are unavailable, direct the user to **Accounts**, and clarify that Cash Wallet is separate when relevant. This change does not enable record-aware assistance or alter authentication, model, limits, endpoint or deployment configuration.

### Goals

1. Make answers accurate across the current modules and settings.
2. Ground instructions in the current source, labels, navigation and user-visible workflows.
3. Remove stale legacy instructions and unsupported feature claims.
4. Handle ambiguity by asking one focused clarification or clearly stating the limitation.
5. Keep responses concise, actionable and appropriate for iPhone use.

### Work sequence

1. **Baseline audit**
   - Inspect the production assistant UI, Pages route, Worker route, prompt/model configuration, rate limits and tests on current `main`.
   - Inventory the current module routes, navigation labels, key workflows and existing help documentation.
   - Compare current assistant answers with the actual application; record concrete gaps only.
2. **Knowledge contract**
   - Build a compact, source-backed app-help inventory covering Dashboard; Activity and Accounts; Payments and Recurring; Budget and Goals; Calendar; Lending; Investments and Wealth; Loans and Liabilities; Reports; Settings, export and recovery.
   - For each workflow record the exact user-facing label, navigation path, prerequisites, important restrictions and known limitations.
   - Mark unverified or unsupported behaviour explicitly. Do not infer a route or control from old documentation.
3. **Implementation**
   - Improve the assistant's maintained app-help knowledge and response instructions.
   - Preserve the existing model, endpoint, authentication, origin checks, rate limits and output/input caps unless a separately approved defect fix requires a change.
   - Do not add financial-data access, history storage, tool execution or record-writing capability.
4. **Validation**
   - Add/update focused tests for every corrected navigation/workflow answer.
   - Test ambiguous wording, unsupported features, stale navigation, prompt injection, requests for personal balances, and requests to create or edit records.
   - Verify that the assistant refuses financial-record questions and mutation requests exactly as it does today.
   - Run exact-head typecheck, lint, unit tests and production build; deploy and inspect the appropriate staging preview.
   - Perform concise iPhone acceptance of the assistant panel and representative questions.
5. **Review and release**
   - Open one coherent PR with scope, changed knowledge, test evidence, staging URL/commit and explicit non-goals.
   - Wait for the user's explicit **Merge** instruction.
   - Treat production deployment as a separate approval and action. Do not deploy merely because the PR is merged.

### Stage 1 exit criteria

- Every in-scope module has verified navigation/help coverage or a clearly stated unsupported status.
- No stale Transactions-tab instructions or invented controls remain.
- Answers match current source and UI labels.
- All safety regression tests pass.
- No financial records are read or mutated.
- Staging and iPhone review pass before merge approval.

## 3. Selected milestone — Stage 2: opt-in screen-aware assistance

**Design approved:** Explicit opt-in toggle, OFF by default. The first slice shares only the current allowlisted section identifier (for example, investments) with each assistant request while enabled. The panel shows the active section name and sharing status. Turning it off stops sharing on subsequent requests. The opt-in preference is not persisted and resets OFF for a new panel session.

**Hard boundaries:** No screenshots, page text, selected records, search terms, balances, transactions, account details, borrower data, investment holdings, backup contents, personal settings or other workspace data. Worker-side allowlisting independently ignores unknown context values. Existing passkey, origin, rate-limit, model and app-help-only controls remain unchanged. No financial-data access or writes.

**Implementation and validation:** PR #397 contains the first implementation slice. Exact-head CI, staging and iPhone acceptance are required before merge. This is not production-enabled until separately approved and deployed.

## 4. Later stages — not part of the current implementation

| Stage | Future capability | Gate |
|---|---|---|
| 2 | Screen-aware help using minimal, non-financial screen/module context. | Separate design, privacy review and explicit approval; no financial-record payload by default. |
| 3 | Read-only financial questions and search. | Separate user approval, explicit capability registry, authoritative domain queries, data minimisation, deterministic calculations and synthetic staging tests. |
| 4 | Prepare financial drafts for user review. | Separate approval; complete preview and explicit confirmation before every write. |
| 5 | Confirmed edits/deletes and complex workflows. | Separate approval per operation class; idempotency, audit, rollback/reconciliation and high-impact safeguards. |

No later stage is automatically authorized by this document. In particular, the assistant must never gain financial-data or write permissions merely because a new module is added.

## 5. Overall My Money project progress

The major My Money Next modernisation and cross-module closeout are complete. The user confirmed the legacy-to-Next data migration is complete. The project is maintenance-led, with only concrete defects, financial/data-safety issues, missing agreed requirements or explicitly selected improvements entering active work.

| Area | Recorded position |
|---|---|
| Dashboard, Activity, Accounts | Production accepted |
| Payments & Recurring | Production accepted |
| Personal Lending | Accepted; frozen against further development |
| Loans & Liabilities | Core workspace implemented and accepted |
| Budget and Goals | Core functionality implemented; cross-module reconciliation coverage merged |
| Investments & Wealth (FM-01H) | PR #383 merged; user confirmed production acceptance |
| Reports & Analytics (FM-01I) | PR #384 merged; user confirmed production acceptance |
| Calendar & Forecast | Boundary/parity safeguards included in #384; user confirmed production acceptance |
| FM-01K cross-module closeout | Complete; synthetic reconciliation tests merged in #385 |
| Legacy-to-Next migration | Complete; closed. Reopen only for a specific discrepancy or explicit request. |

These are project acceptance records, not a claim that every historic production deployment commit has been independently reconstructed.

### Deferred, frozen and inactive

- FM-01J Data Health/Audit/Settings remains deferred.
- Personal Lending redesign/enhancements remain frozen.
- Granular sync conflict redesign and additional sync work remain inactive unless a concrete defect/data-safety issue is reported.
- New Google OAuth/Drive backup integration is not approved active work.
- Additional Worker/D1/backend expansion is not approved active work.
- New PWA/offline scope is not approved active work.
- Optional market-benchmark features and broad redesign remain deferred.
- Migration, cutover, import-recovery and rollback projects remain closed.

Do not interpret these boundaries as permission to remove existing functionality.

## 6. General development workflow

For the assistant milestone and all future work:

1. **Verify:** inspect current `main`, relevant source/docs, open PRs and actual deployed/staging state. Do not rely on old chat summaries as code evidence.
2. **Scope:** identify the concrete defect or selected improvement, affected modules, financial invariants, privacy implications and explicit non-goals.
3. **Protect:** keep synthetic data in staging; preserve records and accepted behaviour; do not broaden permissions or infrastructure.
4. **Batch:** use one focused branch/PR for a coherent change. Include tests and material documentation updates together; avoid micro-PRs and unnecessary docs-only churn.
5. **Validate:** run typecheck, lint, unit/regression tests and production build on the exact PR head; verify the staging deployment commit; test on iPhone when user-facing behaviour changes.
6. **Review:** report changed files, risks, evidence, staging URL, limitations and the exact head SHA.
7. **Merge:** wait for explicit **Merge** approval. “Proceed” authorizes only the action currently discussed.
8. **Deploy:** production Pages deployment requires separate explicit authorization. Worker, D1, bindings, secrets, Cloudflare settings, OAuth and backup changes require their own explicit authorization.
9. **Record:** update the project progress and merge/release ledger with merge SHA, CI, staging acceptance, production workflow run/deployed commit (if verified), and Worker/D1 impact.

### Hard boundaries

- No production changes without explicit approval.
- No personal financial data in public previews, source control or synthetic fixtures.
- No guessed financial figures or parallel calculations.
- No financial mutation by the assistant without a future separately approved draft/review/confirmation flow.
- No paid AI fallback, plan upgrade or unapproved spend.
- A merge is not a deployment; a Pages deployment is not proof of Worker/D1 deployment.

## 7. Immediate next action

Stage 1 knowledge coverage is merged; its staging runtime acceptance remains pending. Stage 2 opt-in section-context work is in PR #397. Complete exact-head CI and staging/iPhone acceptance. Keep the toggle OFF by default and do not add financial-data permissions or write actions.

