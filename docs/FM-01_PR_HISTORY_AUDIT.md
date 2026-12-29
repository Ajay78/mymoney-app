# FM-01 — PR history and documentation audit

**Audit date:** 23 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Integration branch:** `staging-next`  
**Audit coverage:** Original application PR ledger #132–#151, plus subsequent PRs #152–#176 recorded in the appended sections below.  
**Application PR audit baseline:** `staging-next` at `f43688e871a260ecfc77b5c6e7da30dae0d20f4e` (after PR #151). **Documentation follow-up:** PR #152 merged as `8d59dd7cb914ed200746953b727b36107949db57`.

## 1. Purpose and rules

This ledger reconciles the actual GitHub PR history with the project documentation. It distinguishes merged code from closed-unmerged proposals and records the purpose of each PR so future contributors do not infer delivery from a PR title, branch name, old preview or stale status paragraph.

- A PR is part of the staging baseline only when GitHub reports it merged.
- Closed-unmerged PRs are not delivered code. Their branches are not automatically reused.
- Merge commit SHA is recorded only for merged PRs. Head SHA is the reviewed PR head and is not the merge commit.
- A merge to `staging-next` is not a merge to production `main`.
- Historical pre-merge status paragraphs in companion docs are superseded by the latest checkpoint where explicitly stated.
- This ledger records PR scope/status, not proof that every feature in a broad module has full legacy parity.

## 2. PR ledger

| PR | Result | PR head SHA | Merge commit SHA | Scope / documentation significance |
|---:|---|---|---|---|
| #132 | Merged | `e53c1cf6c8d2514cae7beeef25b1eb0c81cf6bab` | `99d9ff025e23cd5ed75516328fe2f2b68c4220fe` | Added separate mock-only React/TypeScript/Vite foundation under `frontend-next/`, starter checks and FM-03 documentation. No production app or data integration. |
| #133 | Merged | `09baa380a836449ed8eee49ec1f91a8cd5bba154` | `5254529d6e4514b3392e4a05b72d4999831ccf06` | Added frontend lockfile, staging isolation audit and staging operations guide; updated contributor/README instructions. |
| #134 | **Closed unmerged** | `22809e8fecce9b6ef9edb6372b75a664270683ca` | — | Proposed Worker Preview D1 isolation change in `wrangler.jsonc`. Not part of the baseline; do not assume this PR changed Worker or D1 configuration. Review current live infrastructure separately before any such work. |
| #135 | Merged | `b81fbdbc98d042491c339a771f3c35fa9de0499f` | `194f8d1edf41b3d0fa8a5bb5da454c039a3f3996` | Delivered first Dashboard visual milestone using synthetic fixtures, summary cards, charts, recent activity, reminders and Financial Health. |
| #136 | **Closed unmerged** | `f9644032a21349772aedb94dca8af452008aaf91` | — | Earlier Dashboard refinement attempt. Not part of baseline; its refinement scope was subsequently delivered through PR #137. Do not cherry-pick or reopen this branch as if merged. |
| #137 | Merged | `4fd2cd03b5a106804750fae991c402f116ced156` | `166b8ca4b653916f5b465a5628cd0246cb36d05f` | Delivered Dashboard accuracy/accessibility refinement: consistent fixture-derived totals, category reconciliation, sample-content labels and removal of inert controls. Supersedes the unmerged #136 attempt. |
| #138 | Merged | `dbd7cced622a031e895c574e12a1200cd49db819` | `97be3c4c01b9243e556be1d88aa6bb0a1964f8be` | Established reusable design tokens and UI primitives plus a mock-only design-system showcase. |
| #139 | Merged | `f27fd449f7c399b2b9d9e91f4f0b9bb25c504744` | `5fcf12800c425e70ef0501ec34836738f202de33` | Delivered main-aligned Home/Activity/Accounts/More navigation and More destinations. Navigation is cross-cutting foundation work; canonical module IDs remain unchanged. |
| #140 | Merged | `e797ae3a34b70dfc334564c1ae23d2dcc704e46e` | `c6ab70ae46670df00cc1b6243ac6643f6cd206e6` | Reconciled roadmap/navigation documentation, clarified canonical FM-01E sequence and created the FM-01E scope document. |
| #141 | Merged | `de273256cfcb6611c854df178ae2ddd7a90253fe` | `0bfecd3271d6189c6c127552a397ed629a3dabce` | Started mock-only Transactions & Accounts workspace: typed ledger, accounts, transactions, balance rules and initial Activity. |
| #142 | Merged | `c586bf1df808dc0e63ca3aa8586373a8cccecd9f` | `6bdf2519588c290163d99e32379ddd5f40585f22` | Restored Account/Cash payment-mode behaviour for Income and Expense, with Cash Wallet separation and tests. |
| #143 | Merged | `698d8b1f27684608e1b86a267333bd5b6f6f30d3` | `910305f1aa994b9b9323f515a789b15b423865b8` | Added transaction detail/edit/delete safeguards and legacy type-specific category dropdown parity. User confirmed relevant transaction/category/financial-safety scenarios on the PR preview; exact-head checks and Pages deployments passed. |
| #144 | Merged | `5a0b662a9e8cb715baaeacb1d0f7dadfb6c92cd6` | `8a5964411c5390cd0e3d8a98f5835f0eae0e1b60` | Established DEC-036 product-preservation standard across agent instructions, PR template, roadmap, feature register and module parity workflow. |
| #145 | Merged | `c0b3a44be4678b6afac842ded2ab1ba5658d9654` | `8accb8b36073834e07ea55d7c72d365f5fb6543d` | Reconciled docs after PR #143 merge, including validation evidence and DEC-037/038 status. |
| #146 | Merged | `c72ca1b8dd9c0d40223014f2553212d2343003d1` | `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79` | Restored account name/purpose/notes editing, free-text purpose and transaction-reference deletion guard. Lending-reference guard and account audit history remain gaps. |
| #147 | Merged | `eb8adcba376a60a71d0eec7a998e1b72009d47cb` | `f6cb0d0cf5481c77c772472fe119585c6bad84d7` | Added Activity period/account/category/amount/type filters, complete search, clear-all, result count, deterministic ordering and compact filter UX. Real linked Lending/Recurring/Audit events remain deferred. |
| #148 | Merged | `322f7c5bbf590ddc0708962ee2cb6292e61304c6` | `d716900588acf488de0a56913e442dc642957db7` | Added account details/recent Activity, Cash Wallet physical adjustments and saved non-mutating reconciliation comparisons. Exact-head TypeScript, ESLint, 57/57 unit tests and production build passed; matching Pages deployment succeeded. |
| #149 | Merged | `a0e2eab9612545679fe579f35d84fe593ff37634` | `790f0ddb1b3e76fba13b1e2849ee6c1875e0cf4c` | Documentation-only design for origin-scoped synthetic browser persistence, validation, atomic audit writes and recovery boundaries. |
| #150 | Merged | `008099a961e182fc4bfb750b4f46a72a552eaa92` | `6cdf624c87974ca162aca4c4dd13222aacc92660` | Implemented versioned localStorage persistence and atomic audit capture for Accounts, Transactions, Cash adjustments and Reconciliations. |
| #151 | Merged | `36b52b3be2c6a9f485186f56fa9ccfa963f3b721` | `f43688e871a260ecfc77b5c6e7da30dae0d20f4e` | Added readable audit history, snapshots, pagination and Summary/Detailed CSV. User reported “Preview passed”; matching merged staging deployment succeeded. |

## 3. Historical PRs not merged

- **#134:** closed without merge. Its proposed Worker Preview D1 configuration is not delivered by this PR. No documentation or future implementation may claim this PR changed Cloudflare Worker/D1 state.
- **#136:** closed without merge. Its Dashboard refinement attempt is not delivered by this PR; the accepted refinement was subsequently delivered by #137.

No code from either closed-unmerged PR is counted in the current staging baseline.

## 4. Current verified project state

- Latest audited integration branch: `staging-next`.
- Latest merge: PR #170, merge commit `bb580c4ef2f7d7064095b06262d57b6485a59cbc`.
- Current open implementation PR: #171, DEC-050 transaction command/confirmation UI, against `staging-next`.
- Latest stable staging alias: `https://staging-next.mymoney-next-staging.pages.dev`; verify the exact PR commit preview before user testing.
- Last explicit user preview acceptance recorded: PR #151 audit history/CSV slice; do not infer acceptance of later PR previews.
- Production: `main` remains unchanged; no production cutover.
- Data boundary: My Money Next remains synthetic-only. Browser-local storage is origin-scoped, unencrypted and unsynchronised; it is not a production backup.
- FM-01E status: In progress. Merged slices do not equal full legacy parity.

## 5. Outstanding parity and documentation obligations

The following remain open and must not be silently marked complete:

1. Complete the legacy capability inventory against the current `main` source and classify every capability Preserve / Improve / New / Change (approval required) / Deferred (reason and revisit point).
2. Implement or explicitly defer with user acceptance the real Personal Lending and Recurring linked-record models, Activity events, edit/delete safeguards and audit event coverage.
3. Restore lending-reference account deletion protection and historical unlinked Cash compatibility.
4. Complete full Data Health checks, safe review/correction workflows and audit rollback/restore parity.
5. Inventory and validate remaining exports, reports, account history and cross-module balance effects.
6. Integrate Dashboard totals with the authoritative ledger when the agreed data/domain boundary is ready.
7. Complete cross-module regression and record any remaining desktop, 320px and iOS Home Screen shortcut acceptance checks.
8. Before every future PR, reconcile all changed feature IDs, decisions, roadmap/backlog status, implementation docs, parity records and historical PR status. After merge, record the actual merge SHA, deployment evidence, tests, user acceptance and remaining gaps.

## 6. Documentation-only follow-up — PR #152\n\nPR #152 (`docs: audit earlier FM-01 PR history and reconcile status`) merged to `staging-next` as `8d59dd7cb914ed200746953b727b36107949db57`. It updated the historical ledger and programme documentation; it did not change application code or production infrastructure. PR #152 is a documentation-maintenance PR, not an additional feature-code slice in the #132–#151 application PR ledger.\n\n## 7. Documentation audit result

This audit found stale pre-merge status statements in the Feature Register, Product Roadmap, FM-01E scope document, storage/audit design document, Decision Log and Frontend Modernisation Plan. Those have been reconciled or explicitly superseded in the same documentation change. The Enhancement Backlog was reviewed; no optional enhancement status changed as a result of PRs #132–#151. No feature was marked Completed because FM-01E has not passed its full parity and exit criteria.


## 8. Subsequent documentation-only PRs — 24 December 2026

The original application PR ledger above covers #132–#151. The following documentation-only PRs extend the programme record and do not add application features:

| PR | Result | PR head SHA | Merge commit SHA | Scope / documentation significance |
|---:|---|---|---|---|
| #153 | Merged | `817ec5f0b0ee4b33e11cd2468c312f2e06b59d34` | `6064f94ebe07b531feab6688840505d0eeec2898` | Reconciled legacy documentation and current frontend status; included the cross-document consistency audit and unresolved staging-isolation/approval-history items. |
| #154 | Merged | `71c6f6a7624c7464982e92889b8057f017e95f4d` | `d998724768afeb5d88e8732cb5c123c89e48df1c` | Added the complete source-level legacy feature parity inventory and the Personal Lending original-principal edit design (DEC-046 / EN-P4-01). Design only; no lending implementation. |
| #160 | Merged | `362744eefc9c4c7a24f638afe9b79bc8b01f2a15` | `b1022ef288914d515b3e9fa62a1a51c6a17e50ec` | Mapped legacy account/ordinary transaction balance inputs, date-effective rules and current Next gaps; documentation only. |

PR #154 established the feature-inventory baseline at that point. Later architecture decisions and PR #160 extend the documentation record; none of these documentation-only changes count as delivered application code or as approval to implement.


## 9. Documentation-only architecture decision after PR #156 — 24 December 2026

Following the merge of PR #156 (architecture proposal), the user approved DEC-048: canonical source records are the sole persisted source of truth and ledger postings/balances are deterministic derived projections. This approval is recorded in the Decision Log and cross-referenced in the FM-01E design and programme documents.

DEC-048 is a product architecture decision, not an application PR or implementation authorisation. It does not change the PR #156 merge record, the active roadmap sequence, application code, schema, data, deployment or production/infrastructure state. The next documentation PR records this decision; all remaining open financial rules and implementation gates remain unresolved.
## 10. Documentation-only architecture decision after PR #158 — 24 December 2026

After PR #158 recorded DEC-048, the user approved DEC-049: use integer minor units (paise for INR) in the financial-domain layer, with explicit decimal-safe compatibility adapters for existing rupee-number records. This is a design decision, not an application PR. It does not authorise implementation, schema/data migration, production integration or new rounding/financial rules. The documentation follow-up PR is recorded separately from the application PR ledger.
## 11. Documentation-only follow-up after PR #158 — DEC-050

Alongside DEC-049, the user initially approved DEC-050 to preserve legacy ordinary-transaction save flexibility. The user then clarified and approved a revised rule on 24 December 2026: check date-effective balance and show a warning requiring explicit confirmation before an ordinary transaction makes it negative; future-dated transactions use projected balances including previously recorded future activity; historical corrections remain possible with confirmation. Lending Pool limits remain strict. This is a product decision, not application delivery or implementation authorisation.


## Documentation-only D1 discovery follow-up — 24 December 2026

A D1 read-only source mapping was prepared in [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md). It maps the legacy account/transaction balance components and save-path behaviour to current Next records, identifies the date-effective DEC-050 requirement and records unresolved historical Cash, reconciliation and Lending/Pool gates. This is documentation/discovery only: no application code, schema, synthetic data, deployment, production main or Cloudflare resource changed. Record the PR number and merge SHA here after the documentation PR is reviewed and merged.


## 12. PR #160 and D1 follow-up — 24 December 2026

PR #160 — [Map legacy account and transaction domain for FM-01E D1](https://github.com/Ajay78/mymoney-app/pull/160) — was squash-merged into `staging-next` with merge commit `b1022ef288914d515b3e9fa62a1a51c6a17e50ec`. It added the initial source-level account/ordinary-transaction mapping and cross-document references; it did not change application code, schema, data, tests or deployment.

PR #161 — [Complete FM-01E D1 Cash and Lending source mapping](https://github.com/Ajay78/mymoney-app/pull/161) — has since been squash-merged to `staging-next` with merge commit `646e9860f4453deab449d32d680dd35797cd1c85`. It added the historical Cash, Cash adjustment, reconciliation, Lending/Pool and same-day DEC-050 source mapping. Documentation only; no application implementation, schema/data migration, production main, Worker, D1, OAuth, Drive backup or Cloudflare setting was changed.


## 13. PR #161 and D1 compatibility audit — 24 December 2026

PR #161 — [Complete FM-01 D1 Cash and Lending source mapping](https://github.com/Ajay78/mymoney-app/pull/161) — was squash-merged into `staging-next` with merge commit `646e9860f4453deab449d32d680dd35797cd1c85`. It added the Cash/Lending/Reconciliation source mapping and cross-document references; it changed documentation only, not application code, schema, data, tests, deployment or production infrastructure.

This entry supersedes the earlier statement in Section 12 that the PR #161 follow-up was not yet merged. The next read-only audit, [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md), extends the D1 evidence. It does not close D1: remaining precision-boundary and executable-fixture gates are still open.


## 14. PR #162 and D1 closure — 24 December 2026

PR #162 — [Complete FM-01E D1 schema and compatibility audit](https://github.com/Ajay78/mymoney-app/pull/162) — was squash-merged into staging-next with merge commit 49839e7f9a58627fc91c9125429f294e58818571. It completed the cross-family field/reference inventory, account-deletion dependency audit, import/export and date/time compatibility trace, numeric/rounding trace, 17-case fixture disposition and nine-test test-only legacy calculation oracle. Frontend Next CI passed typecheck, lint, 76 tests and build on the recorded test head; Pages PR previews succeeded. The Worker preview check failed before deployment because the existing preview D1 binding configuration is absent; no Worker or Cloudflare setting was changed. D1 source discovery is closed; full FM-01E feature parity is not.

## 15. D2 implementation authorisation — 24 December 2026

After PR #162 merged, the user authorised the initial D2 slice. The work is on feature/fm01e-d2-money-date-foundation and is limited to pure TypeScript integer-paise money primitives, explicit rupee-number compatibility adapters, date-only calendar utilities, and tests. It does not change UI behaviour, the transaction ledger, persistence/schema, real data, backend services, Cloudflare configuration or production main. D3 account-posting projections remain a separate approval gate.

## 16. PR #163 — Initial FM-01E D2 money/date utilities — 24 December 2026

PR #163 — [Establish FM-01E D2 money and date primitives](https://github.com/Ajay78/mymoney-app/pull/163) — merged to staging-next as `62069a8842fecc77cfd83305d16513b67515608c`. It implements the first user-authorised D2 slice under DEC-051:
- branded safe-integer MinorUnits (paise for INR);
- exact decimal-string/BigInt rupee-to-paise conversion and explicit paise-to-rupee adapters;
- safe-integer arithmetic with overflow checks;
- validated Gregorian DateOnly parsing, comparison and calendar-day arithmetic;
- instant-to-date conversion requiring an explicit IANA timezone;
- focused unit tests for money precision, legacy adapters, date boundaries and Asia/Kolkata midnight.

Observed verification on implementation commit 3a849618f96fdb461333e405b6057efe82af9f6a: TypeScript typecheck, ESLint, unit tests (9 files / 89 tests) and production build all passed. Both Pages PR previews succeeded: mymoney-next-staging at https://2019a98d.mymoney-next-staging.pages.dev and mymoney-staging at https://cc870d22.mymoney-staging.pages.dev. Subsequent PR commits only reconciled documentation; implementation/test files were unchanged.

PR #163 does not change UI behaviour, the existing transaction ledger, balance selectors, persistence/schema, sample financial data, backend services or production infrastructure. No Worker/D1/OAuth/Drive/Cloudflare setting or production deployment is included. The user authorised the D2 slice; exact-head typecheck, ESLint, 89 tests and production build passed, and both Pages PR previews succeeded. The merge is staging-only; D3 account-posting projections remain a separate gate.


## 17. PR #164 — D2 typed domain record contracts — 24 December 2026

PR #164 — [Add FM-01E D2 typed domain record contracts](https://github.com/Ajay78/mymoney-app/pull/164) — was squash-merged to `staging-next` as `e888dbab9808fa216267bbe73fd36417890e5d74`. It adds standalone adapters for legacy Accounts, Transactions, Cash Adjustments and Reconciliation snapshots. The adapters map legacy Account `bank`/`opening` to domain fields and integer paise, preserve blank opening dates, optional-field presence, historical Cash inclusion, recurring/Lending provenance, historical unlinked Cash transactions and unknown source fields. Malformed dates/amounts are surfaced as field-level issues and the original raw values remain recoverable. Reconciliation remains a snapshot, not a posting.

The PR adds focused round-trip and malformed-record tests plus `docs/FM-01E_D2_DOMAIN_RECORD_CONTRACTS.md`. Exact-head GitHub Actions verification passed TypeScript typecheck, ESLint, unit tests and production build; the matching Pages preview deployed successfully and the user approved it. No UI, workspace store, schema, postings, balance calculation, sample data, production main, Worker, D1, OAuth, Drive backup or Cloudflare configuration changed. The merge is staging-only.


## 18. PR #165 — D2 pure domain record validation — 24 December 2026

PR #165 — [Add FM-01E D2 pure domain record validation](https://github.com/Ajay78/mymoney-app/pull/165) — adds deterministic, non-mutating structural validators for typed Account, Transaction, Cash Adjustment and Reconciliation records under DEC-053. It separates hard errors from review warnings; preserves unknown legacy transaction kinds and historical unlinked transactions; requires distinct transfer source/destination accounts; and validates reconciliation snapshots without recalculating their stored difference. Seven focused tests cover the validators.

The PR also reconciled the earlier PR #164 status in the Feature Register, Product Roadmap, FM-01E design and Transactions & Accounts scope. A full pre-merge documentation audit found and corrected those stale pre-merge status statements; the historical PR ledger entries #132–#164 were reviewed for merge/status consistency. Exact-head GitHub Actions run #160 (run ID `51502471515`) passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages preview deployed successfully for implementation head `56505b3de8a48d6f4c271d6cfd2908fddfc83eff`: https://abd1ff5a.mymoney-staging.pages.dev. Automatic Cloudflare Worker build failed and was not deployed; no Worker or Cloudflare configuration was changed.

PR #165 was squash-merged to `staging-next` after explicit user approval. Verified merge commit: `7984786991147a310ddb1be3e9f626f298c21e78`. No workspace/store integration, UI, schema/persistence, balance projection/postings, DEC-050 command enforcement, import/export, Lending/Pool calculation, data migration, backend, D1, OAuth, Drive backup or production `main` change is included. D3 account-posting projection remains separately gated.


## 19. FM-01E D2 pure-domain foundation closeout — 24 December 2026

D2 closeout is documented in [FM-01E D2 closeout](FM-01E_D2_CLOSEOUT.md). The approved pure-domain scope is implemented by PR #163 (money/date primitives), PR #164 (typed domain record contracts and non-mutating legacy adapters) and PR #165 (pure structural validators); PR #166 reconciles PR #165's merge evidence. Recorded exact-head CI and Pages preview evidence is summarised in the closeout document. Do not infer test counts for PRs #164/#165 where workflow metadata did not report them.

D2 completion is limited to primitives, typed record compatibility and structural validation. It does not implement workspace-aware date-effective checks, DEC-050 runtime warning/confirmation, UI/store integration, schema/data migration or full FM-01E parity. D3 was subsequently authorised under DEC-054; its first pure account-posting slice is tracked in PR #168. Production `main`, Worker, D1, OAuth, Drive backup and Cloudflare settings remain unchanged.


## 20. FM-01E D3 first account-posting projection — 24 December 2026

The first D3 implementation slice is documented in [FM-01E D3 account-posting projection](FM-01E_D3_ACCOUNT_POSTINGS.md). It adds a pure TypeScript projection from typed Account, ordinary Transaction and Cash Adjustment source records to deterministic signed account postings and an as-of breakdown. Focused tests cover opening balances, Income/Expense/Investment, both transfer legs and conservation, Cash opening/history, Cash adjustments, date filtering, malformed/undated records and the exclusion of reconciliation/audit from posting inputs.

The slice is deliberately not wired into the workspace/store/UI and does not persist postings. Lending, Lending Pool, Recurring, linked interest, account deletion guards and DEC-050 runtime confirmation remain open. No schema/data migration, backend/Worker/D1/OAuth/Drive integration, production deployment or Cloudflare configuration change is included. Exact-head GitHub Actions run #175 on `9182a2f8ec80bf642da64f8a3e5c3c3757702077` passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages deployed the exact reviewed commit successfully at https://91191952.mymoney-staging.pages.dev. PR #168 was squash-merged to `staging-next` as `84a5f1bb01b1f156c770b760801b3aee3b63280e`. The separate Worker build failed and was not deployed; no Worker or Cloudflare configuration was changed.


## 21. PR #168 — D3 pure account-posting projection — 24 December 2026

PR #168 — [Add D3 pure account-posting projection](https://github.com/Ajay78/mymoney-app/pull/168) — was squash-merged to `staging-next` as `84a5f1bb01b1f156c770b760801b3aee3b63280e`. Reviewed head: `9182a2f8ec80bf642da64f8a3e5c3c3757702077`. Exact-head GitHub Actions run #175 passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages deployed that exact reviewed commit successfully at https://91191952.mymoney-staging.pages.dev. The separate `mymoney-app` Worker build failed and was not deployed; no Worker or Cloudflare configuration was changed. The PR adds only a pure deterministic projection over typed Account, ordinary Transaction and Cash Adjustment records; no UI/store integration, persisted postings, schema/data migration, Lending/Pool/Recurring integration, DEC-050 runtime confirmation or production `main` change is included. FM-01E remains In progress and full parity gates remain open.


## 22. PR #170 — D3 pure DEC-050 date-effective balance assessment — 24 December 2026

PR #170 — [Pure DEC-050 date-effective balance assessment](https://github.com/Ajay78/mymoney-app/pull/170) — was squash-merged into staging-next as bb580c4ef2f7d7064095b06262d57b6485a59cbc. It adds a pure assessment over typed Account, Transaction and Cash Adjustment records using the D3 account-posting projection. It includes previously recorded events on or before the candidate effective date (including future-dated records), excludes the previous candidate ID when editing, uses date-bucket same-day semantics and assesses transfer legs atomically. Outcomes distinguish ready, confirmation-required, review-required and invalid. GitHub Actions run #183 passed on implementation commit 5d97df5990bed81497cd4b0ab56b1eb42837f907, and Cloudflare Pages preview https://d9fd750a.mymoney-staging.pages.dev was recorded for that same implementation commit. Documentation-only commits subsequently advanced the final PR head to 691a179c9a1acbbfda910d6d21b27df7e592d560 before merge; the recorded preview evidence must not be represented as a deployment of that later documentation head. The PR was merged after the user's explicit merge instruction. The implementation does not mutate or save records, change the transaction command/UI, integrate the workspace store, or claim DEC-050 runtime enforcement. No schema/data migration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production main changes are included.

## 23. PR #171 — DEC-050 transaction command and confirmation UI — 24 December 2026

PR #171 — [Enforce DEC-050 balance warning in transaction entry](https://github.com/Ajay78/mymoney-app/pull/171) — was squash-merged to `staging-next` as `7f673e87bd97aead7a70c5338bc31e50776792e3`. Final reviewed head: `df5b37dc353a7bb7968cb834909bc78593a50120`. Exact-head GitHub Actions run #199 (ID `51509600912`) passed typecheck, ESLint, unit tests and production build. The user tested the staging preview and confirmed the warning behaviour works. The PR wires the pure DEC-050 assessment into staging Activity save flow for Expense, Investment and Transfer, including date-effective future-event ordering, explicit confirmation for negative projected balances, fresh reassessment before save, edit exclusion, historical Cash treatment and review-required handling. This is staging mock-workspace functionality only; it does not add persisted postings, schema/data migration, Lending/Pool/Recurring integration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production `main` changes. FM-01E remains In progress; historical correction/import parity, linked-module integration, account reference/deletion safeguards and full legacy parity remain open.

## 24. PR #171 — DEC-050 transaction command and confirmation UI — 24 December 2026

PR #171 — [Enforce DEC-050 balance warning in transaction entry](https://github.com/Ajay78/mymoney-app/pull/171) — was squash-merged to `staging-next` as `7f673e87bd97aead7a70c5338bc31e50776792e3`. Final reviewed head: `df5b37dc353a7bb7968cb834909bc78593a50120`. Exact-head GitHub Actions run #199 (ID `51509600912`) passed. The user tested the staging preview and confirmed the warning behaviour works. The PR wires the pure DEC-050 assessment into staging Activity save flow for Expense, Investment and Transfer, including date-effective future-event ordering, explicit confirmation for negative projected balances, fresh reassessment before save, edit exclusion, historical Cash treatment and review-required handling. This is staging mock-workspace functionality only; it does not add persisted postings, schema/data migration, Lending/Pool/Recurring integration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production `main` changes. FM-01E remains In progress; historical correction/import parity, linked-module integration, account reference/deletion safeguards and full legacy parity remain open.


## 25. PR #172 — post-merge documentation reconciliation — 24 December 2026

PR #172 — [Reconcile PR #171 merge and FM-01E roadmap status](https://github.com/Ajay78/mymoney-app/pull/172) — was merged to `staging-next` as `17f8995de67ee0c84b3613d8c92727ff516ba9de`. It is documentation-only and records the PR #171 merge, exact-head CI and the user's staging acceptance. No application code, financial data, schema, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production `main` changes were included.

## 26. PR #173 — Lending/Pool projection scope proposal — 24 December 2026

PR #173 — [Propose next FM-01E Lending and Pool projection slice](https://github.com/Ajay78/mymoney-app/pull/173) — was merged to `staging-next` as `8273d199e69e1b3c9abd69d047f25ffac0ca4f8f`. It was a documentation-only scope proposal; the user approved its implementation scope, recorded as DEC-057. The subsequent implementation was delivered separately in PR #174.

## 27. PR #174 — D3 pure Lending and Lending Pool projection — 24 December 2026

PR #174 — [Add pure Lending and Pool account projections](https://github.com/Ajay78/mymoney-app/pull/174) — merged to staging-next as 00ac592d94945b99a417b2694a71681de112218f. The implementation added typed, raw-preserving Lending/Pool adapters, a pure account projection extension for loan/repayment principal and account-funded Pool transfers, a pure Pool projection for funds/lending/repayments/adjustments, and exactly-once linked-interest handling. Focused tests cover account/Pool effects, Cash history, dedicated Pool opening duplicate exclusion, duplicate linked interest and malformed records.

Exact-head GitHub Actions run #232 passed typecheck, ESLint, unit tests and production build on runtime commit 30898337920c1a92807f4b2e083ac37ed3f57e5f. The PR did not include UI/store/save-command integration, persisted postings, Recurring, schema/data migration, real financial data, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production main.

## 28. PR #175 — initial Personal Lending and Pool workspace integration — 24 December 2026

PR #175 — [Add Personal Lending and Lending Pool workspace](https://github.com/Ajay78/mymoney-app/pull/175) — is open and unmerged against staging-next on work/fm01e-lending-ui. Current PR head: 1c61a8cab36d837d73c0b465172246c5d0f4e529. Runtime code commit: 31d9129c917e27b2526d926f2b5d46a9a51e97f2; exact-head runtime GitHub Actions run #240 passed typecheck, ESLint, unit tests and production build. The current PR-head preview deployed successfully at https://6b5106e5.mymoney-next-staging.pages.dev from commit 1c61a8cab36d837d73c0b465172246c5d0f4e529.

The initial workspace adds More navigation, borrower search/status filters, loan creation/details editing, repayment create/edit/delete with linked Income updated atomically in the mock workspace, Pool opening/funding/adjustment/reconciliation creation, derived balances, strict Pool safeguards, audit labels and borrower/Pool CSV exports. It is staging mock-workspace functionality only. User runtime acceptance, iPhone Safari, Home Screen shortcut and responsive checks remain pending; no merge approval has been given.

Known remaining parity gaps: complete accrued/pending/prepaid/advance-credit interest calculations and exact month-matching boundaries; borrower PDF/full statement parity; Pool fund/adjustment edit/delete; date-specific Pool reconciliation/adjustment behaviour; linked-account deletion/reference safeguards; complete historical Cash include/exclude workflows; full module parity/regression and mobile runtime checks. Personal Lending/Pool must not be marked complete. No production main, real financial data, schema migration, Worker, D1, OAuth, Drive backup or Cloudflare configuration changes are included.

## 29. PR #176 — product-wide experience modernisation direction — 24 December 2026

PR #176 — [Document My Money experience modernisation direction](https://github.com/Ajay78/mymoney-app/pull/176) — records DEC-058 and adds the product-wide UX research/design plan. It formalises that migration's primary purpose is product modernisation and UI/UX enhancement, using leading finance/fintech apps as research inspiration rather than copying legacy layouts or competitor designs. It adds the design principles, competitive research method, shared design-system scope, module experience directions, required design deliverables, staging/quality gates and success measures. Documentation-only: no application code, financial behaviour, data/schema, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production main changes. This PR does not mark any module complete or authorise a visual implementation; individual implementation slices remain subject to DEC-036 and explicit staging/merge approval.


## 30. PR #177 — competitive UX research and Dashboard experience blueprint — 24 December 2026

PR #177 — [Add competitive UX research and Dashboard blueprint](https://github.com/Ajay78/mymoney-app/pull/177) — is a documentation-only proposal against `staging-next`, based on PR #176 merge commit `616cfc17dc13117e8af9e94174a513d8a1a29cf0`. It adds `docs/DASHBOARD_UX_BLUEPRINT.md`, documenting a dated pattern review of Monarch Money, Copilot Money, YNAB, Revolut India and Groww; a My Money-specific Dashboard information architecture; mobile/desktop composition; visual and interaction direction; shared component needs; acceptance gates; and future Lending UX recommendations. It reconciles the Frontend Modernisation Plan, Product Roadmap, Enhancement Backlog and Feature Register. No runtime code, financial calculations, data model, schema, navigation, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production `main` changes are included. The Dashboard prototype remains a separate next deliverable. PR #175 Personal Lending remains open pending user acceptance and parity work. PR #177 requires separate explicit merge approval.


## PR #175 — Personal Lending / Pool staging delivery and deferred work — 24 December 2026

PR #175 adds the initial Personal Lending workspace, repayment lifecycle, Pool create flows, derived Pool view, CSV exports and audit event labels to the isolated Next staging workspace. It consumes the pure D3 projection from PR #174 and uses optional backward-compatible browser-local Lending/Pool collections. No real-data migration, persisted posting ledger, backend or production infrastructure is introduced.

The user reports the preview is working but has some issues. The symptoms were not individually specified in this checkpoint, so they remain untriaged and unresolved; do not claim they are fixed. Exact-head Actions run #241 passed on `1c61a8cab36d837d73c0b465172246c5d0f4e529`; exact-head Pages deployment is `https://6b5106e5.mymoney-next-staging.pages.dev` (`6b5106e5-b77f-43ea-83e9-fb7c01efe0bf`). This evidence establishes build/deployment and user-reported partial operation, not full parity or device acceptance.

Held follow-up work: full legacy interest due/pending/prepaid/advance-credit carry-forward and ±5-day/month-end matching; borrower PDF and full statements; Pool movement edit/delete and complete audit lifecycle; date-specific reconciliation; all Lending/Pool account-reference deletion safeguards; historical Cash include/exclude workflows and linked effects; complete module/cross-module and iPhone Safari/Home Screen/desktop regression. EN-P4-01 original principal editing remains design-only. Keep FM-01E and Personal Lending/Pool In progress. Next follow-up must record reproducible issue details before implementation; do not silently fold unresolved defects into optional backlog.

PR #175 is a partial staging integration milestone only. No financial-rule changes, production `main`, real financial data, Worker, D1, OAuth, Google Drive backup or Cloudflare configuration changes are authorised or included.


## 31. PR #178 — shared design-system foundation specification — 24 December 2026

PR #178 is a documentation-only continuation of DEC-058. It audits the existing staging starter system (`frontend-next/src/design-system/`) and defines a reusable token contract, component/pattern catalogue, layout/navigation rules, accessibility and responsive acceptance, preview/test strategy and Dashboard handoff. It explicitly preserves the existing system as the starting point and does not implement runtime UI, change financial behaviour, alter navigation/data/schema, or touch production/infrastructure. It also reconciles the PR #175 partial merge status: PR #175 is merged to `staging-next` as `c296bf345045bcfc4cd03354f6fe559dc382614c`; user-reported issues and known parity gaps remain held and unresolved. Dashboard wireframe/high-fidelity prototype remains the next design milestone after the shared-system direction is reviewed.


## 32. PR #179 — shared design-system implementation — 24 December 2026

PR #179 — [Extend shared design system with financial patterns](https://github.com/Ajay78/mymoney-app/pull/179) — merged into `staging-next` as `aca425637d6c5d5ed8dfc57c81b778db8f135681` after explicit user approval. It extends semantic design tokens, adds presentational FinancialMetric, InlineAlert, ProgressBar, CollapsibleSection and TransactionRow patterns, expands the synthetic-data showcase and adds focused tests. It does not integrate patterns into live financial workflows or change financial rules, navigation, data/schema, persistence, backend or production. PR #178 remains the merged specification baseline.


## 24 December 2026 — PR #179 and Dashboard prototype checkpoint

- PR #179 merged to `staging-next`; merge commit: `aca425637d6c5d5ed8dfc57c81b778db8f135681`; reviewed feature head: `8fd06f0e4e2898e664987d63b8074a9025293756`.
- PR #179 adds the shared design-system implementation and semantic financial presentation patterns. It does not integrate them into runtime financial workflows.
- Production `main` remained unchanged at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` at verification.
- Dashboard prototype work starts separately on `feat/dashboard-high-fidelity-prototype`, based on `staging-next`. Synthetic data only; not merged or user-accepted at this checkpoint.
- The prototype represents financial position, monthly money flow, attention, goals/progress and recent activity. Runtime integration and all financial-rule/data/infrastructure changes remain deferred and require separate approval.


## PR #180 — Dashboard concept prototype and visual revision 2 — 24 December 2026

PR #180 — feat: build high-fidelity Dashboard prototype — remains open and unmerged against staging-next. Initial revision 1 was deployed as an isolated synthetic-data showcase but the user reported that it looked too similar to the existing My Money dashboard. Source review confirmed the cause: it reused the familiar metric-card, balance-strip, chart-panel, reminder-list and activity-card composition. Following user approval to rethink the design, revision 2 changes the visual grammar: deep ink financial-position stage and asset-mix visual; compact asset breakdown; money-flow allocation narrative; contrasting priority rail; compact goal progress; and editorial activity timeline. Quick capture remains non-functional. All values are synthetic; no live app state, personal data, financial rules, navigation, persistence, backend or production infrastructure is touched. Documentation is recorded in DASHBOARD_PROTOTYPE.md and DASHBOARD_VISUAL_REVISION_2.md. PR remains unmerged pending exact-head CI, updated Pages deployment, iPhone review and explicit user acceptance. Do not merge without explicit user instruction.

### PR #180 exact-head validation checkpoint — 24 December 2026

Superseded by the PR #180 preview-routing and usability refinement checkpoint below. The earlier URL belonged to the legacy `mymoney-staging` Pages project, not the Next frontend project.

## PR #180 — Dashboard preview routing and usability refinement — 24 December 2026

PR #180 remains open and unmerged against `staging-next`; its head at this checkpoint is `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2`. The prior shared preview link used the wrong Cloudflare Pages project: `mymoney-staging` is configured for the repository root and serves the legacy app, while `mymoney-next-staging` is configured with root `frontend-next`, build command `npm run build` and output `dist`, and serves the new frontend. The exact Dashboard route is `/?showcase=dashboard` on the latter host. This is a project-selection/configuration diagnosis; no Cloudflare project settings were changed.

The follow-up PR #180 code adds preview-only dashboard layer visibility controls and reset, an explainable calculation-based insight preview (not AI), clearer Quick Capture selection feedback without transaction creation, dynamic date text, and complete masking of sample financial amounts. Tests cover the new interactions. GitHub Actions run `51531126791` passed TypeScript typecheck, ESLint, unit tests and production build for head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2`. Cloudflare Pages deployed the exact code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` successfully at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard; the deployed page content was checked. Subsequent PR commits reconcile documentation only. User iPhone review remains pending. No runtime integration, financial rule, navigation, persistence, schema, Worker, D1, OAuth, Drive, production main or Cloudflare resource change is included.


## PR #180 follow-up — Dashboard theme switch — 24 December 2026

After reviewing the latest prototype, the user said the new Dashboard feels better than the previous design and requested a dark-mode switching option. A Light/Dark switch and separately authored dark palette were added to the existing PR #180 prototype, with a focused test for switching in both directions and accessible pressed state. Scope remains isolated, synthetic-data-only and preview-state-only; no global app theme, persistence, OS preference detection, financial behaviour, backend, infrastructure or production changes. Documentation updated in the Dashboard prototype, revision notes, Feature Register, Roadmap and Enhancement Backlog. PR #180 remains open and unmerged pending validation and explicit merge approval.


### PR #180 theme-switch validation evidence — 24 December 2026

- Exact code/test head: `741ac747a790cf619f94f0a171a620fc1847b2f7`.
- GitHub Actions run `51533653722`: TypeScript typecheck, ESLint, unit tests and production build all passed.
- Cloudflare Pages project `mymoney-next-staging`, preview deployment `eac147db`, exact commit match, deploy stage success: https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard.
- Browser automation confirmed concept route, Light → Dark and Dark → Light, accessible-name changes and dark overall treatment. No data was submitted or modified.
- 375px viewport emulation unavailable; iPhone Safari/Home Screen shortcut validation remains open.
- PR #180 remains open/unmerged. No production, financial rules, runtime integration, global theme preference or persistence changes.


### PR #180 — user iPhone theme check — 24 December 2026

The user confirmed that the deployed Dashboard preview and Light/Dark switch are working on their iPhone. This records user-reported device validation for the theme interaction. No defect was reported. The prototype remains isolated and synthetic-data-only; theme preference is not persisted or global. PR #180 remains open and unmerged pending explicit merge approval. This is not full Dashboard parity acceptance or production release approval.

### PR #180 documentation reconciliation — 24 December 2026

The PR documentation now records the user-reported iPhone validation and distinguishes the prototype's temporary Light/Dark switch from a future product-wide appearance preference. The PR branch includes these documentation-only reconciliation commits; consult the live PR for its current head SHA. Runtime/code validation remains tied to code/test head `741ac747a790cf619f94f0a171a620fc1847b2f7`, Actions run `51533653722`, and Pages deployment `eac147db` at `https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard`; later changes are documentation-only. PR #180 is open and unmerged. Production `main` remains unchanged.

## PR #180 merge reconciliation — 24 December 2026

Earlier entries in this ledger that say PR #180 is open/unmerged are superseded by the verified live merge. PR #180 (`feat: build high-fidelity Dashboard prototype`) merged into `staging-next` at merge commit `e9588a989e008080606f2a739179850e6162d1d8`, with base parent `aca425637d6c5d5ed8dfc57c81b778db8f135681`. Its code includes the isolated synthetic Dashboard prototype and the opt-in showcase route; it does not replace the default app Dashboard or connect live financial data. The user's iPhone confirmation of the concept and Light/Dark switch is recorded as prototype-level device feedback, not full module parity acceptance.

### PR #181 — Dashboard showcase route hook-safety fix

- **Title:** `fix: connect dashboard showcase route`
- **Base:** `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`.
- **Head at this audit:** `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9` on `fix/dashboard-prototype-route`.
- **Scope:** Route the explicit `?showcase=dashboard` path through a hook-free wrapper and add a regression test; normal app rendering remains through `AppContent`.
- **State:** Open, unmerged at the time of this audit. Do not infer merge or deployment from the PR's existence. Recheck exact-head CI and Pages deployment before further action.
- **Safety:** Synthetic prototype only; no financial data, backend, persistence, Worker/D1, production `main` or infrastructure changes.

This reconciliation supersedes all earlier statements in this ledger that PR #180 remains open/unmerged or that its iPhone theme check is still pending. Historical validation details remain valid for the specific code/test heads and deployments they identify; they are not claims about later commits.

### PR #181 exact-head validation update — 24 December 2026

The latest exact-head checks for `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9` have now completed:

- GitHub Actions run `51537123282` passed TypeScript typecheck, ESLint, unit tests and production build.
- Cloudflare Pages project `mymoney-next-staging` deployed the exact commit successfully as preview `https://8c0d9e14.mymoney-next-staging.pages.dev/?showcase=dashboard`.
- The separate legacy Pages project `mymoney-staging` also reported a successful deployment, but it is not the modern Next staging project and must not be used for prototype review.
- Two Cloudflare Workers build checks (`docs-fm03-isolation-audit-2026-12-23` and `mymoney-app`) reported failures. These are Worker build checks, not the successful `mymoney-next-staging` Pages deployment; they must be triaged separately and do not establish a Worker deployment or a Pages failure.
- PR #181 remains open and unmerged. The exact modern preview deployment is verified by the Pages check, but browser/device verification and explicit merge approval remain separate gates.


## PR #183 — Dashboard route verification and DEC-059 documentation reconciliation — 24 December 2026

- Title: docs: reconcile Dashboard route and runtime integration scope (documentation-only after cleanup).
- Base: staging-next at ba73b1085c1a4dbb2cab9f6e2c44e4e94571b24e (after PR #182).
- The showcase route was already implemented by merged PR #180 in frontend-next/src/main.tsx; this PR does not add a new route.
- The redundant App.tsx wrapper and corresponding App.test.tsx route test were removed after confirming the existing entrypoint route. The normal root route remains unchanged.
- Exact-head code verification before docs-only reconciliation: Actions run 51539451301 passed TypeScript, ESLint, unit tests and production build; Pages deployment d7e4828f-f5d0-41ed-a30e-d85b8ef87e68 deployed code/test head 525657d5a67505299c98e4e1e0242938d4bb9ddc; browser checks passed concept route, Light/Dark, layout panel, Quick Capture selection/close and normal-root-route isolation.
- Current PR #183 branch is documentation-only and adds DEC-059 plus status reconciliation; exact latest-head CI/Pages checks are pending.
- PR #181 is stale/diverged from current staging and its proposed App.tsx wrapper is redundant; do not merge it.
- Safety: no production main, real financial data, backend, Worker/D1/OAuth/Drive or Cloudflare infrastructure change. Dashboard remains synthetic-only; DEC-059 authorises a separate read-only staging-workspace integration.


## PR #184 — Dashboard read-only workspace integration — 24 December 2026

- Title: feat: integrate Dashboard with staging workspace projections.
- Base: staging-next at ba73b1085c1a4dbb2cab9f6e2c44e4e94571b24e (after PR #182).
- Head at initial review: a3550da04c58b033c92bc66545d5dcd6ba3d0a98 on feat/dashboard-readonly-workspace-integration.
- Scope: DEC-059 read-only WorkspaceSnapshot subscription; pure Dashboard selector; reuse D3 account/Lending/Pool projection; actual period flow and recent activity; Pool separation; explicit unavailable states for unimplemented sources; Activity/Accounts navigation handoff; focused tests.
- CI: Actions run 51540750890 was in progress at this checkpoint. Update with final exact-head run result after all documentation/code commits.
- Pages: exact latest-head deployment and browser verification pending.
- State: Open/unmerged; explicit user merge approval required.
- Relationship: PR #183 was closed unmerged as superseded by PR #184. PR #180 already introduced the showcase route in main.tsx. PR #181 remains stale/open and must not be merged.
- Safety: synthetic/browser-local staging workspace only; no source-record writes, new financial rules, schema migration, backend, Worker/D1/OAuth/Drive, Cloudflare infrastructure or production main.


## PR #181 and PR #183 closure correction — 24 December 2026

PR #181 was closed unmerged because PR #180 already implements the showcase route in main.tsx; the additional App.tsx wrapper was redundant. PR #183 was closed unmerged as a superseded documentation-only branch. No code from either was merged. PR #184 carries the relevant DEC-059 documentation and the active read-only Dashboard workspace integration. Keep this closure status authoritative in future audits.


### PR #184 final exact-code-head verification — 24 December 2026

- Verified code head: 1fa8c70769d1fd68e2406806ecc4189b97fec115.
- GitHub Actions run 51541341260: passed TypeScript typecheck, ESLint, unit tests and production build.
- Cloudflare Pages deployment ef349bc6-580a-40dd-817f-063fe96affda: success; exact preview https://ef349bc6.mymoney-next-staging.pages.dev/?showcase=dashboard.
- Browser run 0fc30947-e2ea-461b-80f9-1facfc47ac37: completed successfully. Verified expected workspace values (₹2,43,150 tracked accounts; ₹2,34,500 bank; ₹8,650 Cash Wallet; ₹50,000 income; ₹15,500 expenses; ₹34,500 surplus), absence of legacy sample figures/alerts/goals, not-net-worth labelling, separate Pool, unavailable states, hide/show, Light/Dark, layout, Quick Capture handoff without save, and Activity/Accounts routes. No records changed.
- Documentation-only commits after this code head preserve the tested application code; record their final CI/Pages result separately when complete.
- State: PR #184 open/unmerged; user iPhone/Home Screen review, explicit staging acceptance and separate merge approval remain pending. Default-route promotion is not approved.
- PR #181 and PR #183 are closed unmerged. PR #180 remains the merged showcase-route implementation.



## Dashboard default Home promotion candidate — 24 December 2026

- **Base:** `staging-next` at PR #184 merge commit `72f1043732d67707a38334427b1c30fe7a236471`.
- **Branch:** `feat/dashboard-default-staging-home`.
- **Purpose:** Make the PR #184 read-only WorkspaceSnapshot-backed Dashboard the normal Home route on staging, instead of leaving it behind `?showcase=dashboard`; add safe-area-aware iPhone bottom navigation for Home, Activity, Accounts and More.
- **Implementation:** App's default `dashboard` section renders the existing Dashboard component. Dashboard data selector, date-effective projections, Pool separation and source-record read-only boundary are unchanged. Activity/Accounts/More links hand off through existing `?section=` routes. The old sample-data Home is no longer the default route in this candidate.
- **Safety:** No financial rules, source records, persistence, schema, Worker/D1/OAuth/Drive, Cloudflare infrastructure or production `main` changes.
- **Status:** Candidate branch only; PR creation, exact-head CI, normal-root Pages deployment, browser/mobile/accessibility regression and user acceptance are pending. Do not merge or call Dashboard complete before the gates pass.
- **Next:** After Dashboard acceptance, reconcile the existing FM-01E PR #186 onto the latest `staging-next` base and continue Transactions & Accounts.



### PR #187 — Workspace-backed Dashboard as default staging Home — 24 December 2026

- **Title:** `feat: make workspace-backed Dashboard the staging Home`.
- **Base:** `staging-next` at PR #184 merge `72f1043732d67707a38334427b1c30fe7a236471`.
- **Branch / exact verified head:** `feat/dashboard-default-staging-home` / `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86`.
- **Scope:** Render the PR #184 read-only workspace-backed Dashboard on the normal Home route; add safe-area-aware Home/Activity/Accounts/More mobile tabs; use shared App navigation state; update default-route and standalone Dashboard tests.
- **CI:** Actions run `51547119904` passed TypeScript, ESLint, unit tests and production build at the exact head.
- **Pages:** deployment `32d93121-a3a5-46bf-ae85-53432196c20b` succeeded for the exact head; normal-root preview https://32d93121.mymoney-next-staging.pages.dev/ .
- **Browser:** run `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` confirmed normal-root Dashboard, source-derived values, no legacy fixture figures, disclaimers, period/masking/theme/layout, Quick Capture handoff and navigation. No records changed.
- **Open validation:** Browser automation could not emulate 375px iPhone dimensions or visually inspect safe-area inset; actual iPhone Safari/Home Screen review and explicit user acceptance remain required.
- **State:** Open, unmerged. Do not merge or promote to production without the user's explicit approval. Dashboard remains In Progress until acceptance. FM-01E remains next.


### PR #187 follow-up UX refinement — 24 December 2026

After the user's review of the three-dot control concept, PR #187 was refined on the same feature branch: the overflow menu is removed; the header is reduced to brand and staging marker; balance masking is placed on the Financial Position card; and a visible Customize action is placed beside the Dashboard introduction. A temporary local appearance toggle is available within Customize, with global persistent theme preferences explicitly deferred to FM-01J. Code and docs changes remain staging-only and unmerged pending exact-head CI, preview verification and user acceptance.


### Dashboard-wide Hide/Show control — 24 December 2026

The privacy toggle is a Dashboard-level control, not part of Financial Position. Its placement is beside the introduction actions, in the order **Add a record → Hide/Show → Customize**. It remains available even when Financial Position is unchecked in Customize. When enabled, it masks every rendered monetary amount across visible Dashboard sections (account balances, money-flow totals/breakdown/insight and recent-activity amounts) while retaining dates, labels, descriptions, counts and percentage context. It is display-only: calculations, projections, source records and other modules are unchanged. Customize controls section visibility independently and must not reset the privacy state. The global preference is currently component-local preview state and is not represented as persisted or app-wide.


### Hide/Show refinement verification — 24 December 2026

The implementation commit `413b9794e2ca00b38964f0b17393efbdeed2f960` passed GitHub Actions run `51553474815`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The subsequent branch-head commits are documentation-only. The matching code was deployed successfully in Pages preview `https://c2314a9b.mymoney-next-staging.pages.dev/` (deployment `c2314a9b-3630-4bf9-ae96-39ffd9bb60e0`, commit `22e9aad4a5f8e1fc436a8dc4fa58659350047b41`). Browser verification run `eda99bd7-4ccf-4fea-8eba-5ae5a4b0d933` confirmed action order, masking of all visible monetary values, Hide/Show availability and operation with Financial Position hidden, independent section visibility/reset, and Quick Capture no-save handoff. No financial records were changed. The browser could not explicitly set a mobile viewport; actual iPhone Safari/Home Screen review remains pending. PR #187 remains open/unmerged pending user staging acceptance and explicit merge approval.


### Legacy Dashboard comparison audit — 24 December 2026

Compared the current workspace-backed Dashboard preview with the earlier reference preview `a4dc21f5.mymoney-next-staging.pages.dev`. The older screen had a six-month income/expense chart, category-spend breakdown, four summary metrics, a Coming Up payments panel, expandable Financial Health, a five-part balance strip, and a persistent workspace navigation/sidebar. The newer screen improves privacy masking, section customisation, the Financial Position composition, explicit read-only/data-quality messaging, and avoids presenting unverified sample values as personal financial facts.

**Important provenance finding:** the earlier Dashboard implementation in `frontend-next/src/App.tsx` contains hard-coded illustrative `overallTotals`, `monthlyTotals`, `categories`, `activity`, and `upcoming` fixtures. Those figures and reminder rows are not a valid data source and must not be copied into the workspace-backed Dashboard. The older visual capabilities are useful parity references, but must be rebuilt from canonical workspace records and module projections.

**Parity gaps to carry forward (not silently dropped):**
- Six-month cash-flow trend: derive monthly income/expense aggregates from dated canonical transactions; no hard-coded historical series.
- Category spending breakdown: aggregate expense transactions by their real category; handle uncategorised/invalid categories transparently.
- Upcoming commitments and Financial Health: integrate only after Payments & Recurring and Budgets/Goals provide canonical, date-aware data; never invent due items or status.
- Full asset/lending context: reconcile investment holdings, lending receivable and liabilities through the appropriate Investments, Lending and Wealth projections; keep Lending Pool separate and avoid double-counting account balances, receivables or invested cash.
- Navigation continuity: ensure Home, Activity, Accounts and More are consistently reachable on desktop and mobile without adding duplicate navigation systems.
- Period context: the flow heading is now period-aware ("Your month, decoded" for monthly periods; "Your money, decoded" for Overall).

The previous version's demo-only values (including its sample category percentages, sample upcoming payments, sample investment valuation and sample total assets) are expressly excluded from production-like staging data. The Dashboard remains read-only; these parity capabilities require separate selector/domain tests and source-module integration before they can be represented as live figures.


### Dashboard UX follow-up — 24 December 2026

The Customize panel now has an explicit accessible close control and Escape-key dismissal. The privacy action label reflects the next action: **Hide amounts** while values are visible and **Show amounts** while values are masked. The Overall period heading reads "Your money, decoded" rather than the month-specific heading. These are display-only refinements and do not change data or financial rules.


### Dashboard follow-up UX verification — 24 December 2026

Current branch head `a30fc73f0dfd997aa7e0279d5161ab4e02b2ffe5) passed GitHub Actions run `51555383553`: TypeScript typecheck, ESLint, all unit tests and production build. A preceding intermediate run failed because the App-level accessibility test still expected the old "Hide balances" label; the assertion was corrected to "Hide amounts"/"Show amounts", and the final run passed.

Exact-head Pages preview `https://f53c1ee3.mymoney-next-staging.pages.dev/` deployed successfully (deployment `f53c1ee3-3e23-4770-a843-5eab25c52843`). Browser smoke run `eefe3bc3-7511-4644-bb9d-c9182d66e3d9` passed all four exact-head checks: Customize close button, Escape dismissal, dynamic privacy action label, and Overall-specific heading. A prior preview browser run `72dbac7f-fd5c-42b7-8aab-4a9a67e275ae` additionally verified Customize reopen/section toggles and no data mutation. Exact viewport dimensions could not be obtained; real iPhone Safari/Home Screen and safe-area review remain outstanding. PR #187 remains open and unmerged pending user acceptance.



### PR #187 — iPhone privacy action button fit follow-up — 24 December 2026

The user reviewed the current staging Dashboard on iPhone and reported that the Hide amounts / Show amounts text extended outside its button. A CSS-only mobile layout refinement rebalances the three action columns and constrains the privacy button's sizing, icon spacing and box model, including a narrow-width rule. The action order, accessible labels, display-only masking and financial behaviour are unchanged. Exact-head CI and a refreshed staging preview must be verified before asking the user to recheck. PR #187 remains open/unmerged; no production changes.


### Stacked Dashboard PR verification workflow — 24 December 2026

The Frontend Next verification workflow was extended to include pull requests targeting `feat/dashboard-default-staging-home`, in addition to `staging-next`. This enables stacked follow-up PRs such as #188 to run TypeScript, ESLint, unit tests and production build before #187 merges. This is a CI trigger-only change; it does not alter app runtime, source records, Worker/D1/OAuth/Drive, Cloudflare infrastructure or production. The updated workflow passed PR #187 Actions run `51560525904`; PR #188's final code/test head passed run `51560753454`.

### PR #188 — canonical Dashboard cash-flow and category parity — 24 December 2026

PR #188 (`feat: restore canonical Dashboard cash-flow and category views`) is stacked on PR #187 because the target Home Dashboard component is introduced there. It adds EN-DASH-01 (six-month canonical income/expense trend) and EN-DASH-02 (selected-period canonical expense-category breakdown), with tests and responsive styles. The exact app-code head `6e33b0c899d387e0168093b368030218af92cc4a` deployed to https://4569ac3a.mymoney-next-staging.pages.dev/ and passed browser run `18c46838-5a90-41b5-be21-3a36bf0ab8b0`: six months, partial current month, both series, Household category, reconciliation and no visible runtime errors; no records were mutated. Final verification head `a3cd482c9fb8340926fddf8a7c8d5bfa1ec09371` passed Actions run `51560753454`: TypeScript, ESLint, 160/160 tests across 16 files and production build. The CI workflow was extended on the PR #187 branch to allow stacked PR validation before #187 merges. PR #188 remains open/unmerged; after #187 is accepted and merged, retarget #188 to `staging-next`, reconcile, rerun exact-head checks and obtain user acceptance before merge.

### PR #188 base reconciliation and final check — 24 December 2026

After PR #187's CI workflow and documentation updates, PR #188 was synchronized with the latest base branch. Merge commit `48a07ec2536d98b201682999ef7131fecd5f1bbe` now contains both PR #187's latest base and the PR #188 implementation; compare reports the follow-up branch ahead by 28 commits and behind by zero. Final exact merge-commit verification run `51561305970` passed TypeScript, ESLint, all 160 tests and production build. PR #188 remains open/unmerged pending user staging review and the #187-before-#188 approval sequence.

### PR #187 — merged after user staging acceptance — 24 December 2026

PR #187 (`feat: make workspace-backed Dashboard the staging Home`) was merged to `staging-next` after the user confirmed the iPhone staging review passed. GitHub reports successful merge commit `374ce46e9d5abda616e38421de479f091fcc87a5`. Exact PR-head Frontend Next verification run `51562290435` passed. This is a staging-branch merge only; it does not change production `main`.

### PR #188 — retargeted and reconciled after PR #187 merge — 24 December 2026

After PR #187 merged, PR #188 was retargeted from `feat/dashboard-default-staging-home` to `staging-next`. Its branch was reconciled with merge commit `813864e7df561ed65be75e2bd91689f6f4db4cbb`, whose parents are the prior PR #188 head `3583737253613d17502b1e0c1812d39d2883df30` and PR #187 merge commit `374ce46e9d5abda616e38421de479f091fcc87a5`. The comparison now reports 30 commits ahead and zero behind; GitHub reports the PR mergeable. User staging review of the Dashboard parity preview passed. Exact-head verification run `51562290435` was queued at the time of this documentation update. PR #188 remains open/unmerged pending exact-head CI/preview confirmation and separate explicit merge approval. No production `main` changes.


## PR #188 final merge record — 24 December 2026

- **PR:** #188 — `feat: restore canonical Dashboard cash-flow and category views`.
- **Final base:** `staging-next`.
- **Final head:** `d7df086693c89616ceb13215cad8de8ff86933e3`.
- **Merge commit:** `4e0aeee8ec6d1ded572f03fe2f16785df920987d`.
- **Sequence:** PR #187 merged first at `374ce46e9d5abda6168093b368030218af92cc4a`; PR #188 was then retargeted to `staging-next`, reconciled with zero commits behind, and merged after explicit user approval.
- **User acceptance:** User confirmed the iPhone staging review passed.
- **Exact-head CI:** Actions run `51562486118` passed TypeScript typecheck, ESLint, unit tests and production build.
- **Exact-head Pages:** `mymoney-next-staging` deployed successfully at https://6317adcf.mymoney-next-staging.pages.dev; legacy `mymoney-staging` also deployed successfully at https://2f811f8c.mymoney-staging.pages.dev but is not the authoritative Next frontend preview.
- **Non-blocking Worker preview build failures:** `mymoney-app` failed because Wrangler preview configuration lacks a `previews` block; `docs-fm03-isolation-audit-2026-12-23` failed because its build token belongs to a departed organisation member. These are separate Worker build configuration/credential issues, not Pages deployment failures; no Worker was deployed by PR #188. Track them separately; do not hide or attribute them to the frontend PR.
- **Scope/safety:** Frontend Dashboard and documentation only; canonical read-only transaction projections; no financial rule, source record, schema, backend, Worker, D1, OAuth, Drive, production infrastructure or `main` change.
- **Current state:** PR #188 closed/merged. EN-DASH-01 and EN-DASH-02 are implemented on `staging-next`. Dashboard overall remains In Progress due to remaining parity and module dependencies.

This final record supersedes earlier chronological PR #188 checkpoints in this file that state the PR was open, awaiting CI, awaiting staging acceptance, or awaiting merge approval.


### FM-01E integrated Activity / Accounts hierarchy — 24 December 2026

The user clarified that PR #189 is only an isolated synthetic prototype and cannot establish final iPhone appearance. Work therefore proceeds in a separate integration PR based directly on the current `staging-next` baseline. The real `TransactionsWorkspace` component is being updated rather than routing the app to the showcase. Activity receives read-only Income, Expenses and Invested summaries derived from existing transaction records for the selected Activity period; transfers and future-dated records are excluded, and search/type/account/category filters do not alter the period totals. Accounts receives a single total-balance overview first, with bank/other and Cash Wallet breakdowns, followed immediately by Add account and then the existing account list. Existing financial calculations, DEC-050 command flow, records, persistence, cash adjustment and reconciliation logic remain unchanged by design. PR #189 remains an isolated prototype and must not be described as integrated implementation or final iPhone acceptance. The new integration PR must pass exact-head CI, deployed normal-root Activity/Accounts route checks, regression tests and user iPhone visual review before any merge. No production `main` changes.


### PR #190 — integrated Activity / Accounts hierarchy — exact-head verification — 24 December 2026

- **PR:** [#190](https://github.com/Ajay78/mymoney-app/pull/190), target `staging-next`, still open/unmerged.
- **Final code head:** `be8915fff07e6fffecd01ff5e3c488fd6437cc96`.
- **Exact-head GitHub Actions:** run `51568810595` completed successfully: TypeScript typecheck, ESLint, all unit tests and production build passed. The immediately preceding test attempt exposed a test-selector issue because the Period control is inside collapsed filters; the test now expands filters before selecting the period. The final exact-head run passed.
- **Exact-head Cloudflare Pages:** project `mymoney-next-staging`, deployment `a5813313-d51c-4c55-befb-1dd1e66d3d80`, URL `https://a5813313.mymoney-next-staging.pages.dev`, stable branch alias `https://feat-fm01e-activity-accounts-ryzn.mymoney-next-staging.pages.dev`; deployment stage succeeded for the exact final code head.
- **Normal-route content/DOM verification:** `?section=activity` exposes the three summary cards (synthetic staging values: Income ₹50,000, Expenses ₹15,500, Invested ₹0) before the Activity toolbar. `?section=accounts` exposes Total account balance ₹2,43,150, followed immediately by Add account, then the existing account heading/list; bank/other ₹2,34,500 and Cash Wallet ₹8,650 remain separately disclosed. These values are synthetic browser-local staging fixtures, not the user's real records.
- **Not yet accepted:** rendered visual/device review was not performed. The browser QA skill's required `website-qa` option is not accepted by the currently exposed browser tool schema, so no rendered visual, interaction or iPhone viewport result is claimed. User must inspect both normal routes on iPhone Safari/Home Screen and explicitly accept before merge.
- **Scope:** real `TransactionsWorkspace` presentation/summary integration and focused tests/docs only. No financial-rule, source-record, schema, backend, Worker, D1, OAuth, Drive, production infrastructure or `main` changes. PR #189 remains prototype-only and is not the implementation acceptance target.


### PR #190 — iPhone feedback: align Activity/Accounts visual language with Home — 24 December 2026

User-provided iPhone screenshot showed the correct account information hierarchy but exposed a visual mismatch from Home. A presentation-only refinement was implemented on the PR branch: Home-aligned warm canvas/navy/lime palette, compact white card surfaces, typography/radius/elevation/control styling, shared header branding and SVG line icons in mobile navigation. Existing layout order and financial behaviour remain unchanged. Exact-head checks and fresh Pages deployment are pending; user iPhone visual acceptance must be obtained before merge. This is an initial consistency slice; product-wide design-system adoption remains ongoing.


### PR #190 — root-cause fix for route-dependent header/navigation — 24 December 2026

Follow-up audit established why earlier CSS alignment did not fully solve the user's complaint: DashboardPrototype owned a separate header and bottom navigation and was returned early from App.tsx, bypassing the common shell. Activity/Accounts used App.tsx and could conditionally display a fifth contextual tab. PR #190 removes Dashboard's duplicate global shell and renders Dashboard content inside the common App shell; global mobile navigation is consistently Home / Activity / Accounts / More. This is an architectural correction, not merely a palette tweak. Verify final iPhone appearance and interactions before merge.


## PR #190 — post-merge status correction and FM-01E parity follow-up — 24 December 2026

**Authoritative status:** PR #190 is closed and merged to `staging-next` as merge commit `b3086f67f6d7f8ce6d28219a94032f445beffbfa`. The staging branch head at the start of the follow-up audit was this merge commit; production `main` remained `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. The earlier chronological PR #190 entries above that describe it as open/unmerged, awaiting iPhone acceptance or merge are historical checkpoints and are superseded by this final merge record. PR #189 remains closed and unmerged as a prototype only.

A new source-level comparison is documented in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md). It uses the actual legacy frontend `main:index.html` (not the Worker in `src/index.js`) and the current Next `TransactionsWorkspace`, store, adapters and domain projections. It confirms PR #190 delivered the approved layout integration, not full FM-01E parity. Open gaps include Lending-aware account deletion, full canonical balance projection integration, historical Cash review, lossless optional/null source fields, linked Lending Activity, recurring-linked lifecycle, and complete Data Health/export coverage.

The audit is documentation-only. No source code, financial records, production resources or Cloudflare configuration changed. Follow-up implementation must remain on staging branches with separate PRs, exact-head checks, full historical documentation reconciliation and explicit user merge approval.


## FM-01E-01 — lossless workspace contracts and account reference registry — 24 December 2026

Implementation branch: `feat/fm01e-01-lossless-contracts-reference-registry`, based on PR #191 merge `d631d303f0f736d326a8f6d876f0cfb85c6c56fa`. Changes are limited to Next frontend source/tests and documentation. The slice adds legacy-compatible nullable/absent Account openingDate and Transaction accountId, unknown field/type preservation, unknown-kind non-posting, preservation of extra transaction fields on edit, a pure cross-module account reference registry, and account deletion blocking for references currently present in WorkspaceSnapshot. Future Recurring, payment commitment and Cash review collections are not yet wired. PR #192 final exact-head CI passed at `3bd8923c8f6a712e68f29848ee690550393484aa` (run `51576804274`): TypeScript, ESLint, unit tests and production build. Cloudflare Pages preview success is currently reported for earlier commit `f5ae0cfb5436680c6fbc4cb2aae5636f1b3525cf`, not the final PR head; current-head preview/visual review remains unverified. No schema migration, real-data import, production or backend changes.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## Historical PR state reconciliation and FM-01E-02 — 24 December 2026

The following GitHub states were rechecked on 24 December 2026:
- **Merged to `staging-next`:** #174 (pure Lending/Pool projections), #175 (Personal Lending/Pool workspace), #187 (workspace-backed Dashboard), #188 (Dashboard cash-flow/category views), #190 (Activity summaries and Accounts hierarchy), #191 (Activity/Accounts parity audit).
- **Open/unmerged:** #192 (FM-01E-01 lossless contracts/reference registry), #193 (isolated synthetic FM-01E test workspace, stacked on #192), #194 (FM-01E-02 unified account-balance integration, stacked on #192).
- **Production:** `main` remains untouched by this staging work. No PR merge is authorised by these implementation checkpoints.

PR #194 adds `frontend-next/src/domain/workspace-account-balances.ts` and focused tests, and routes the Accounts overview and date-specific reconciliation calculation through the common read model. Current PR head is `8d4dbb36535dafbd0a4c9196dd346a9b35701fac`; exact-head GitHub Actions and Pages checks are still in progress at the time of this note. The current Cloudflare check reports the legacy `mymoney-staging` project, not proof of a correct `mymoney-next-staging` preview. Do not share it as the review URL.

**Audit finding:** PR #192's prose specifies that unknown historical transaction kinds do not post, while `frontend-next/src/domain/account-postings.ts` currently applies a legacy non-Income/non-Transfer outflow rule. This conflict must be resolved against the legacy source and documented before acceptance; PR #194 makes no policy choice.

No schema/data migration, real financial data, backend, Worker, D1, OAuth, Google Drive, Cloudflare configuration or production changes are included. PR #194 remains draft and unmerged; no user acceptance or merge is claimed.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


### PR #193 consolidation into PR #194 — 24 December 2026

PR #193's synthetic test workspace is now integrated into the PR #194 account-balance branch by merge commit `0eb7a6ec2a28d57429ce5121aabf1bb82c724fbf` (first parent PR #194 head `fffde53dd4f0753a963caa74c1e16aa260ae58b8`; second parent PR #193 head `a158cd076d5f4d9d72d247502f93c849f693cfa6`). The consolidation preserves the test fixture, dedicated storage namespace, staging/local activation, confirmation-gated load/reset, guide and tests. PR #194's more complete reactive Activity/Accounts implementation is retained; PR #193's overlapping subscription patch is intentionally not overlaid. The separate PR #193 is now redundant and should be closed only after the consolidated exact-head CI passes. No PR has been merged to `staging-next` or production `main` by this consolidation.


## Personal Lending UX modernisation — PR-history audit — 24 December 2026

Before starting this UI slice, the implementation history was reconciled against PR #174 (pure Lending/Pool projections), PR #175 (Personal Lending workspace and its explicitly open parity gaps), PR #192 (lossless contracts/reference registry), PR #193 (synthetic test fixtures only) and PR #194 (unified account-balance projection). The new branch `feat/fm01g-lending-ux-modernisation` starts from PR #194 head `7809128dabf405598204c8ebdbd7c0d31f0f2df1` and is stacked on that draft PR; it does not bypass the earlier dependency chain.

Current UI commits:
- `8c951a3f88ceb881861d1b270d81dbf4c1f2d372` — Lending overview hierarchy and summary metrics.
- `440d818d4d1737493d7e147db9d3418ee5e98404` — rely on shared App navigation; remove the module-local Back-to-More action.
- `fdecd94e447913d9c4fb0c39a550aee764b74894` — align Lending component styling and responsive surfaces with the shared Dashboard design language.

Design/implementation scope and preserved behaviours are in [FM-01G Personal Lending UX Modernisation](FM-01G_PERSONAL_LENDING_UX_MODERNISATION.md). This UI-only slice does not close PR #175's remaining interest-position, PDF statement, Pool edit/delete, audit lifecycle, historical Cash or account-reference gaps. Exact-head CI, Pages preview, browser regression, mobile/accessibility checks and user acceptance are pending. No PR merge or production action is approved.


### Lending Pool empty-state follow-up — 24 December 2026

The first read-only browser pass on PR #195 confirmed the shared shell, overview hierarchy, summary cards, Borrowers / Lending Pool tabs, search, filters and Pool controls. It identified that the Pool activity and reconciliation history headings rendered without guidance when there were no records. PR #195 now adds explicit empty-state copy for both sections and a component test covering those states plus overview/source-data immutability. This is a presentation-only correction. Updated exact-head Pages deployment and automated verification are pending.


### PR #196 — shared shell, appearance, navigation and module customisation — 24 December 2026

User review of PR #195 identified four cross-cutting UX gaps. PR #196 (feat/shared-shell-theme-customise-consistency) is stacked on PR #195 and inherits the PR #194 dependency chain. It centralises Lending forms on the shared design-system Dialog/Button/input patterns; adds section URL/history handling and active More navigation; lifts light/dark appearance to App and applies it across routes; and adds all ten More modules to Dashboard Customise plus a module launcher. UI-only local preference keys are separate from finance records. No financial behaviour is intentionally changed. Earlier PRs #174, #175, #187, #188, #190, #191, #192, #193, #194 and #195 were reviewed. Exact-head CI, Pages deployment, browser/mobile/accessibility verification and user acceptance pending. PR remains open/unmerged.


**PR #196 verification checkpoint — 24 December 2026:** Code head 3042f79f020cd6a839eaada2822b7a2ebf1f8de5 passed the exact-head Cloudflare Pages build (tsc -b && vite build) and deployment to mymoney-next-staging, deployment ID 4670814d-515e-4cfc-a37e-457335a3ce11, preview https://feat-shared-shell-theme-cust.mymoney-next-staging.pages.dev. Read-only browser regression confirmed all ten Customise modules, shortcut hide/show isolation, theme state toggle, More active route and shared Lending dialogs, with no visible runtime errors or financial record mutations. Screenshot-based dark styling could not be fully assessed due to screenshot rate limiting; Back/Forward testing was limited. GitHub Actions runs/status checks are absent for this stacked head, so ESLint and Vitest execution are not verified. A popstate unit test was added. iPhone, desktop, accessibility and user acceptance remain pending; PR #196 is open/unmerged.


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


### Stacked PR consolidation — 24 December 2026

The open delivery path has been simplified without discarding work:

- PR #193 was closed as superseded after its synthetic fixture, isolated storage, test controls, tests and guide were integrated into PR #194 and then into PR #195. Its overlapping Activity/Accounts subscription patch was intentionally superseded by PR #194's stronger reactive implementation.
- PR #194 was closed as superseded after exact-head GitHub Actions run `51598923007` passed at `1bd182433fff5be26daba4e87723e9c95e4b001c`. Its balance projection, legacy unknown-kind regression test, docs and PR #193 consolidation are preserved in PR #195 through merge commit `c9cec66f1758038aa7a75c7c6ad12e8a9b418065`.
- PR #195 now targets `feat/fm01e-01-lossless-contracts-reference-registry` (PR #192), leaving the intended two-PR chain #192 → #195. PR #195 includes a regression test that the default All-loans view shows settled records.
- PR #192 remains open/unmerged to `staging-next`. PR #195 remains open and unmerged. Its current exact-head Actions result and current-head `mymoney-next-staging` preview are not yet verified. No production `main` changes.


### PR #195 consolidated verification record — 24 December 2026

The first full CI run on consolidated source/test head `55d5e4b8bcec75c822ea32891688861839b4ae6a` failed five tests (run `51600124590`): a stale mobile-navigation text expectation, missing jsdom `dialog.showModal` polyfill in App tests, an uncontrolled Dashboard theme test after appearance became App-owned, and two Lending assertions that queried ambiguous roles/text. The fixes were test-only: assert the actual SVG-labelled permanent tabs and contextual text, install the dialog polyfill, render Dashboard with a controlled theme harness, scope the settled status to its loan card, and associate form assertions with their labelled inputs.

The corrected source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed run `51600517102`: TypeScript, ESLint, all unit tests and production build. The exact code/test head is verified. The Pages bot's legacy `mymoney-staging` attempt and separate Worker build are not accepted as the `mymoney-next-staging` preview; current-head isolated Pages deployment and iPhone review remain pending. No PR merge to `staging-next` or `main` occurred.


### Exact consolidated Pages preview — 24 December 2026

The current PR #195 branch head `b158cbba46a8aefae91bc3f03c4f84aa5e4935b6` deployed successfully as a **preview** to the correct isolated Cloudflare Pages project `mymoney-next-staging`: deployment `aeb214c0-4376-4325-a838-7bc6d700382c`, URL `https://aeb214c0.mymoney-next-staging.pages.dev`. Initialize, clone, build and deploy stages all succeeded. A read-only browser fetch confirmed the Dashboard shell renders and the opt-in `?testData=1&section=more` route exposes the synthetic test-workspace control; no test fixture was loaded and no records were changed. The source/test code head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102`; commits from that source/test head to the deployed PR head are documentation-only. Manual iPhone review remains pending. The Pages project has production deployments disabled; this is not a production release.


## Current staging merge and draft PR status — 24 December 2026

- **PR #192** merged into staging-next; merge commit 39613380edc098d0777a113adf08a962a85bb6df.
- **PR #195** merged into staging-next after #192; merge commit 9e34d75468788c8579ef8eb4c6447d7888aec7f9. The branch includes the consolidated PR #193/#194 work and PR #196 integration. The user reviewed the resulting staging app and confirmed all working.
- PR #193 and #194 remain closed as superseded, with their useful implementation carried forward. The #192 → #195 chain is no longer open; both PRs are merged.
- **PR #197** is a separate draft to staging-next, branch feat/fm01e-04-historical-cash-review, implementing FM-01E-04. It adds the historical Cash review queue, atomic transaction/repayment + linked-interest update, explicit decision history, audit readability and deletion-reference integration. It is not merged and does not change main.
- Exact-head verification and the correct mymoney-next-staging preview for PR #197 are recorded in the PR checks. Worker build checks have failed on this frontend-only branch; no Worker deployment is part of the PR. Static page extraction confirmed the Data Health section renders. Interactive browser/iPhone QA was not completed because the installed browser QA skill parameter is rejected by the connected automation tool; do not describe this as a functional or visual browser pass.
- Production main, production Pages, Worker/D1, OAuth, Google Drive and real financial data remain untouched. PR #197 remains draft pending user review and explicit merge approval.


## Superseding current staging checkpoint — PRs #197 and #198 — 24 December 2026

- **PR #197** merged into `staging-next` as `8b6628d985e4a86b58a7ef536c26d7fb147632c9`. It implements FM-01E-04 historical Cash review, including explicit Link only / Link and include / Leave unlinked decisions, linked-interest atomicity, balance preview, audit history and account-deletion reference integration. The user confirmed the merged staging app works. Both Pages deployments for the merge succeeded; separate Worker build failures did not deploy or change a Worker.
- **PR #198** is draft/open/unmerged on `feat/fm01e-05-linked-activity-events`, targeting `staging-next`. It adds Activity and account-detail display of Account/Cash Lending principal events sourced from the canonical projection, keeps principal distinct from Income/Expense, excludes Pool movements from account Activity and avoids linked-interest duplication. Exact-head automated checks and isolated Pages preview are pending; manual iPhone acceptance is pending.
- Earlier statements in this ledger describing PR #197 as draft/unmerged are historical and superseded by this checkpoint. PR #198 does not change production `main`; FM-01E remains In Progress.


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


## PR #198 merge and FM-01E-02 follow-up — 25 December 2026

PR #198 (FM-01E-05) was merged into `staging-next` as commit `0499a759128066e3898c3b29b49dd09356d2d2aa`. The exact implementation head `3d6fcc44af7380c000123adbad0195c4b808c6f7` passed Actions run `51717180480` (TypeScript, ESLint, unit tests and production build). The post-merge isolated Pages deployment `0e132c7a-7eca-43d1-b945-b9b8696fbd7b` built and deployed successfully at `https://0e132c7a.mymoney-next-staging.pages.dev`. The user confirmed the post-merge staging check passed. Production `main` was not changed.

PR #197 (FM-01E-04) was already merged into `staging-next` as `8b6628d985e4a86b58a7ef536c26d7fb147632c9`; user staging confirmation was recorded. Historical notes that either PR remains draft/unmerged are superseded.

The next active slice is FM-01E-02 projection issue visibility on `feat/fm01e-02-projection-issue-visibility`: preserve issue code, field and account context from the canonical projection and show account-associated review warnings in Account Details. This changes diagnostics/presentation only. Exact-head verification and preview remain pending. FM-01E stays In Progress; no production or financial-rule change is authorised.


## PR #199 exact-head verification checkpoint — 25 December 2026

PR #199 code/documentation head `739828d6b1d29cc12508051bad307f00f48aa116` passed GitHub Actions run `51758767754`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head deployed successfully to the isolated `mymoney-next-staging` Pages project as deployment `d8c909a8-f001-4a44-8231-f440828344d9`, preview `https://d8c909a8.mymoney-next-staging.pages.dev`. A read-only fetch of the synthetic Accounts route confirmed the app and Accounts page render. This did not expand an account's detail panel or exercise a projection warning with malformed fixture data; no sample data was loaded and no records were changed by the check. User iPhone/device acceptance remains pending.

PR #199 remains open and unmerged to `staging-next`. Its scope is diagnostic/presentation-only: issue code, field and account context are retained and account-associated projection warnings are displayed in Account Details. No balance formula, date treatment, source record, financial rule, production service or real financial data is changed. Keep FM-01E In Progress; full differential legacy balance/reconciliation breakdown coverage and the other recorded parity gates remain open.


## PR #199 staging acceptance — 25 December 2026

The user reported “Passed” for the PR #199 staging review. Record this as user staging acceptance for the FM-01E-02 projection issue visibility slice. Latest code head: `db24c1320a70f2f2c45a9f059eae98d4c44f07b7`. GitHub Actions run `51759138520` completed successfully (TypeScript, ESLint, unit tests and production build). Exact-head Cloudflare Pages deployment `bc5920d2-760b-4e25-816e-ac2ce6af44d5` succeeded at `https://bc5920d2.mymoney-next-staging.pages.dev`; branch alias: `https://feat-fm01e-02-projection-iss.mymoney-next-staging.pages.dev`.

PR #199 remains open and unmerged; user acceptance is not an instruction to merge. Production `main` is untouched. Cloudflare's separate Worker integration check reported a failed build/not deployed for `mymoney-app`; this PR changes frontend files only and does not change Worker source or deploy a Worker. Track that separately rather than treating it as a Pages failure or as a successful Worker deploy.

This acceptance closes only the FM-01E-02 issue-visibility slice. FM-01E remains In Progress pending remaining differential legacy balance/reconciliation coverage and other parity gates.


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

Draft PR #203: https://github.com/Ajay78/mymoney-app/pull/203. This test-only slice compares the workspace account-balance read model against the D1 legacy `accountBalanceBreakdown` oracle across mixed Income/Expense/Investment/unknown-kind activity, ordinary-account transfer legs, Lending principal/repayments, non-balance-affecting records, Account-funded Pool contributions, Cash opening dates, historical include/exclude, Cash adjustments, future activity and undated references. The test oracle now counts linked invalid-date transaction references before applying valid-date Cash exclusion, matching the exact legacy breakdown order.

**Approved exceptions are not mislabelled as parity:** DEC-054 explicitly requires atomic historical Cash-opening transfer treatment, which differs from the legacy breakdown's per-account treatment when one endpoint is a not-yet-open Cash Wallet. PR #198 also approved explicit Cash Wallet-funded Pool contributions as a two-sided Cash Wallet/Pool movement, while legacy account breakdown only counted Account-source Pool funds. Preserve both documented contracts; do not silently change financial behaviour.

PR #203 changes tests only; no application source, financial formula, source record, UI, schema, Worker, D1, OAuth, Drive, production configuration or production `main` is changed. Exact-head CI, Pages deployment and device acceptance are pending. FM-01E remains **In Progress**; FM-01F remains blocked pending remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

Final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (TypeScript, ESLint, unit tests, production build). Exact-head isolated Pages preview deployed successfully: https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). Earlier failing test run was corrected; final head is green. The change remains test-only. User iPhone/device acceptance is pending; PR #203 remains draft/open/unmerged. No production resource or real data was touched; no browser automation success is claimed.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## PR — FM-01E-09 account-deletion reference-safety regression — 25 December 2026

A focused test-only slice adds workspace integration tests for all live reference families supplied to the Next account deletion guard: transfer destination, Cash adjustment, reconciliation snapshot, Lending loan funding, nested Lending repayment destination, Account-funded Lending Pool funding and retained historical Cash review wallet references. It retains the existing ordinary transaction-reference and unused-account confirmation tests, and adds a negative control proving Cash-sourced Pool funding is not misclassified as an account reference. Tests verify that blocked deletion does not proceed to confirmation or remove the account.

The slice does not add recurring-template or payment-commitment collections. Although the pure reference registry has adapters for both, they are not live in the Next workspace; the legacy `main` deletion guard also omits them. Those gaps remain open until the canonical modules are integrated and the deletion command receives their collections. No production, data, schema, Worker, D1, OAuth or Drive changes; no financial rules changed. PR number, exact head, CI and preview evidence will be recorded in the final merged-PR checkpoint.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## Product-direction roadmap refresh — 25 December 2026

This documentation-only change formalises the product transformation principle **“Preserve the intelligence. Reinvent the experience.”** It does not change runtime code, financial rules, data models or canonical FM-01E–FM-01K identifiers.

The roadmap and programme now classify every module capability as Preserve / Improve / Enhance / Consolidate / Retire (explicit approval required) / Defer (with dependency and revisit milestone). Legacy remains the reference for financial correctness, useful capabilities, historical meaning, edge cases and safeguards—not a mandatory screen/navigation blueprint. Each module must include modern product research, target experience and information-architecture design before major implementation.

The dependency-aware execution guidance is now explicit: close FM-01E first; then FM-01F Budgets, Savings Goals, Recurring/Payment Commitments and Calendar; complete the existing partial FM-01G Lending implementation when its FM-01E contracts are stable (it does not depend on FM-01F); then FM-01H Investments/Wealth and Liabilities, FM-01I Analytics/Reports, FM-01J Settings/Backup and full Data Health after dependent modules, and FM-01K Integration/Release. This does not renumber or redefine the canonical workstreams.

Full Data Health/Audit/Corrections is deliberately deferred until all applicable canonical Next modules and record collections are deployed. The current Next slice remains provisional; no piecemeal payment/recurring checks or reference patches should be added early. No capability is retired by this decision.

Historical PR documentation audit for this refresh: PRs #203, #204, #205 and #206 were checked against the current project record. #203 (legacy account-balance oracle test matrix), #205 (live account-deletion reference-safety tests) and their documentation reconciliations #204/#206 are merged to `staging-next`; none changes production. Their relevant merge/head/check/acceptance evidence and remaining FM-01E gaps remain recorded in this ledger and companion module documents. Older pre-merge paragraphs are historical checkpoints and are superseded by their explicit merge-reconciliation sections. FM-01E remains In Progress; do not begin FM-01F implementation until its remaining gates are closed or explicitly accepted/deferred.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## PR #208 and PR #209 — merge history reconciliation (25 December 2026)

| PR | Scope | Final head | Merge commit | Result |
|---|---|---|---|---|
| #208 | Reconcile PR #207 product-direction documentation across six files | `ad7b3c5efaff89fd5f21be4748f3bcf98c2e5e01` | `aab3963687bc313be5d7848f03acc7818bbb1839` | Merged to `staging-next` |
| #209 | FM-01E-10 rendered Activity/Lending integration test; one test file, +55 lines | `db34c998bf3e69cbc5f6fc5be22d0d432a9dc7a6` | `50ab6c27f2ddfb8720b281d83443c74a9e3dc448` | Merged to `staging-next` |

PR #209 exact-head Actions passed TypeScript typecheck, ESLint, unit tests and production build. Exact-head Pages deployments succeeded at `https://1441dfe5.mymoney-next-staging.pages.dev` (Next) and `https://4588da29.mymoney-staging.pages.dev` (legacy). Two unrelated Cloudflare Workers Builds checks failed for separate Worker services; these are not frontend workflow or Pages failures, and no Worker code was changed. The user explicitly instructed both PRs to merge. No separate “Passed” staging-acceptance statement was received for PR #209; do not infer one.

PR #208 is documentation-only. PR #209 is test-only and verifies Lending principal events appear in Activity, linked interest Income is not duplicated, source record details are exposed, and Lending type/account/minimum-amount filters work. Neither changes runtime behaviour, financial rules, schema, persisted data, production services or real financial data.

The resulting `staging-next` head is `50ab6c27f2ddfb8720b281d83443c74a9e3dc448`. FM-01E remains **In Progress**; broader cross-surface/device regression and remaining parity gates are still required. FM-01F remains gated. Production `main` remains untouched.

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


## PR #215 — Activity timeline date grouping — 25 December 2026

Merged to `staging-next`. Groups the Activity timeline by date while retaining newest-first ordering and existing transaction actions. No financial calculation or record contract changed.

## PR #216 — Add/Edit Transaction form hierarchy — 25 December 2026

Merged to `staging-next`. Improved the transaction form's visual hierarchy and grouping. PR #217's requested documentation updates were folded into the #216 work; no separate PR #217 was created.

## PR #218 — Compact Activity filter status and Clear action — 25 December 2026

Merged to `staging-next`. Added a compact active-filter count and a Clear action that remains available when the filter panel is collapsed. Filter semantics unchanged.

## PR #219 — Account search and sorting — 25 December 2026

Merged to `staging-next`. Added account search and balance/name sorting without changing account balances or account records.

## PR #220 — Account purpose selection — 25 December 2026

Merged to `staging-next`. Added a purpose dropdown with an Other/custom-purpose option to account creation. Existing purpose values remain supported.

## PR #221 — Unified Recent Account Activity — 25 December 2026

Merged to `staging-next`. Combined transaction and Lending principal movements in account history while avoiding duplicate linked-interest entries.

## PR #222 — Account Activity latest-five and Show all — 25 December 2026

Merged to `staging-next` (merge commit `b22745bb0220e532e5451a26509fcff34706db0d`). Account Details initially shows the latest five movements with an explicit Show all action.

## PR #223 — Account Activity search — 25 December 2026

Merged to `staging-next`. Added search within an account's activity history; source records and balances remain unchanged.

## PR #224 — Inline Account Activity movement details — 25 December 2026

Merged to `staging-next` (merge commit prefix `bc7f64d8`). Added inline movement details in Account Details without changing transaction or Lending records.

## PR #225 — Account Activity date grouping — 25 December 2026

Merged to `staging-next` (merge commit `a164f21d8402bc85b8854737404e86c8fe582dee`). Exact-head CI and staging deployment passed; user accepted the mobile-tested layout. Account movement history is grouped by date.

## PR #226 — Account Activity direction filters — 25 December 2026

Merged to `staging-next`. Added All movements, Money in and Money out filters to Account Details, composing with search, date grouping, latest-five/Show all and inline details. Final head `ae383c78cb89684b7887cac924cb2233876004c4`; CI passed (run `51811544322`). User accepted the corrected single-column mobile layout. Display-only; balances and persisted records unchanged.

## PR #227 — Activity smart filters and period insights — 25 December 2026

Open against `staging-next`; not merged. Adds quick date ranges, multi-category selection, Cash Wallet versus bank/other-account source filtering, amount-aware search, tappable Income/Expenses summaries and prior-period comparisons. Existing transaction/account contracts and financial rules are unchanged. Validated feature head `5b6cbadf8d619ebe3a21527349091806e79f5b68` passed GitHub Actions run `51814125912` (TypeScript typecheck, ESLint, 258 tests across 25 files, production build). Exact-head Next Pages deployment `3c906d9a-e8f6-49ed-a494-8901e8741501` succeeded at `https://feat-activity-smart-filters.mymoney-next-staging.pages.dev`. User iPhone staging acceptance remains pending; no production changes.
## PR #228 — Remember last-used transaction entry preferences — 25 December 2026

PR #228 adds a small Activity entry-speed improvement: after a transaction is saved successfully, the next Add transaction form in the current workspace session reuses the last-used payment mode and a valid account source for that mode. Cash continues to select only the Cash Wallet; Account mode continues to exclude Cash Wallet. If the remembered account is no longer available or does not match the selected payment mode, the first valid source for that mode is selected. Editing existing transactions retains their recorded values. This is a form convenience only: no financial calculation, transaction schema, account balance, persistence contract or payment-source meaning changes. PR #228 passed validation, was accepted and merged to staging-next as `5b9198c63c47e0f6d87645509bfef7ca2e4d54a4`.

## PR #229 — Duplicate transaction into a fresh draft — 25 December 2026

PR #229 adds a Duplicate action to ordinary Activity transactions. It opens a new, unsaved transaction form populated with the original supported transaction's kind, amount, description, category, source/destination account and notes, while setting the date to today. Saving creates a separate transaction; the original record is not modified. Linked/system-managed records, unsupported historical kinds, and records with missing or incompatible source-account details cannot be duplicated from Activity. Existing balance validation and confirmation run through the ordinary save path. PR #229 passed exact-head CI and staging deployment, was accepted on iPhone and merged to staging-next as `e8bb9ba39799304b9aa4e0a8f4221538cf970969`.

## PR #230 — FM-01E likely duplicate transaction warning — 25 December 2026

PR #230 adds an advisory duplicate check to ordinary Activity transaction entry. It matches on transaction kind, amount, date, source/destination account, payment mode and normalized description; an exact likely match prompts the user to review the existing entry and explicitly choose Save anyway. Legitimate recurring/repeated transactions remain recordable. The current edited record is excluded, linked/system-managed entries are ignored, and changing draft details clears the warning. No automatic blocking, merging, deletion, schema change, balance calculation change or financial-rule change. PR #230 passed CI and exact-head staging, was accepted on iPhone and merged to staging-next as `a8fc3a7f234de9044ad3d6bacd48465d273f2111`. Production main, Worker, D1, OAuth, Drive and real data remain untouched.


## PR #229 — Duplicate transaction into a fresh draft — merged 25 December 2026

PR #229 was merged into `staging-next` after exact-head CI and staging deployment passed and the user accepted the iPhone staging test. Merge commit: `e8bb9ba39799304b9aa4e0a8f4221538cf970969` is the integration base referenced by PR #230; the PR's merge result was recorded in GitHub. Production `main`, Worker, D1, OAuth, Drive and real data were not changed.

## PR #230 — Warn before saving likely duplicate transactions — merged 25 December 2026

PR #230 passed GitHub Actions and exact-head Pages staging deployment, was accepted by the user on iPhone, and merged into `staging-next`. Merge commit: `a8fc3a7f234de9044ad3d6bacd48465d273f2111`. The advisory match uses kind, amount, date, source/destination, payment mode and normalized description; it never permanently blocks intentional repeated payments. Production remains untouched.

## PR #231 — consolidated Activity productivity batch — merged to staging-next

Branch: `feat/activity-transactions-productivity-batch`. Planned and implemented scope includes recent search reuse, richer transaction details, bulk selection, same-kind bulk category correction, confirmed bulk deletion and selected-record CSV export. Bulk operations use the existing store/audit pipeline and exclude linked/system-managed, Lending principal and unsupported historical records. Transfers may be exported or deleted after confirmation but are not eligible for category changes. No financial calculation or transaction schema changes. CI and exact-head staging passed; user accepted and the PR was merged to staging-next.


## PR #232 — Optional split expense allocations — merged to staging-next

Branch: `feat/split-expense-allocations`. Adds an optional category allocation list to one Expense transaction, with positive amount/category validation and exact total matching; edit and duplicate retain allocations. Existing account balance logic continues to post the single parent amount once. Activity search/category filters and details, account movement details and selected CSV export expose allocations. Bulk category correction is withheld for selections containing split expenses. Ordinary expenses remain unchanged. Future budget/report aggregation is deferred to FM-01F/FM-01I. Exact-head Actions run `51890294680` passed; the user accepted the exact PR-head iPhone preview; merge commit `14992d67c3fa1b55e24417e33e3bce87645a6076` deployed successfully to `https://8eab1e2c.mymoney-next-staging.pages.dev`. Production remains untouched.


PR #232 follow-up refinement: grouped expense category choices, added Household Supplies and Vehicle Maintenance & Parking without renaming historical categories, unique allocation validation, blank independent category selection, remaining-amount feedback, neutral split Activity label and mobile row layout correction. The final refined PR head passed CI and exact-head staging; the user accepted the iPhone preview. The exact merge commit deployment also succeeded.

## PR #233 — Split expense lifecycle and cross-surface regression — in progress

Branch: `test/fm01e-13-split-expense-cross-surface`, based on `staging-next` after PR #232 merge commit `14992d67c3fa1b55e24417e33e3bce87645a6076`. Adds workspace-level tests for editing and duplicating split expenses while preserving allocation values and parent identity, showing the breakdown in Activity and Account Details, and checking the parent amount is posted once. Test-only; no runtime or financial-rule change is intended. CI, exact-head Pages preview and user acceptance are pending.

## PR #234 — FM-01E-14 dated balance differential matrix

PR #234 adds one synthetic table-driven test to `legacyDomainOracle.test.ts`. It compares all account breakdown components against the independent D1 legacy oracle for 15 as-of dates and two accounts, covering transaction types, both transfer directions, Cash opening-date and historical include/exclude treatment, Lending principal/repayments, Pool funding, Cash adjustments, undated references and future-dated events. Test-only; no runtime implementation, financial rule, schema, persisted data or production resource changes. Exact-head CI, Pages preview and user iPhone acceptance are pending.


**Approved exceptions retained:** this matrix compares the independent D1 oracle only for scenarios where exact legacy equality is the contract. The DEC-054 atomic treatment of pre-opening Cash transfers and PR #198 Cash Wallet-funded Lending Pool contribution debit/credit are intentionally covered by their dedicated tests and are not redefined by this matrix.


## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.


## PR #239 — FM-01G canonical lending interest position and repayment calculations — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/239
- Final PR head: `c583cbb85d9a714745910bd4efea9683532813f4`; exact-head Actions run `51964224783` passed.
- Merge commit: `16c29471157b35b2e46f8c60df68c7fa79317f8c`.
- Preserved flexible borrower-led repayments, simple monthly interest, ±5-day anniversary matching, first-of-month exception, month-end clamping, explicit half-month overrides, due/received/pending/advance-interest distinctions and future-dated repayment exclusion.
- Added detailed borrower CSV/PDF statement generation and isolated synthetic lending fixtures. User accepted phase-1 calculations on iPhone and confirmed statement export working.
- No production or backend services changed.

## PR #240 — FM-01G legacy parity and lending market benchmark audit — draft audit only

- PR: https://github.com/Ajay78/mymoney-app/pull/240
- Branch `audit/fm01g-lending-benchmark`, based on the PR #239 baseline; draft/open, not merged.
- Original P0 findings were used to guide PRs #241–#243 and are now resolved on staging-next. The audit closeout in `FM-01G_LENDING_LEGACY_AND_MARKET_AUDIT.md` records the delivered result. Do not merge the original draft unchanged.
- Optional ideas (due dates/reminders, expanded transaction linking, forgiveness/write-off, receipts and shareable reminders) remain deferred pending separate design/approval.

## PR #241 — FM-01G borrower-first workflow and guided repayments — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/241
- Final PR head: `c8a55c256e1ace754025715387ceb694f13ee406`; exact-head Actions run `51974549831` passed.
- Merge commit: `9c8edb0322f5090edc76d33c3942a895adc7454b`.
- Added canonical borrower grouping, borrower-level outstanding/pending-interest summaries and recovery analytics; optional elapsed-month suggestions, interest-due preview and editable 25%/50%/full-principal shortcuts; explicit Principal only / Interest only / Both repayment modes; chronological loan activity and settlement clarity; Pool activity/reconciliation review; guarded opening-baseline correction; additive opening balance and corrected Pool CSV.
- User accepted the relevant iPhone staging checks, including repayment/timeline/Pool review and the additive opening-balance/CSV correction.
- Financial rules and Account/Cash/Pool posting semantics unchanged.

## PR #242 — FM-01G guarded loan deletion and impact preview — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/242
- Final PR head: `889deb3b00f595b68a364e0e01476777a378dc56`; exact-head Actions run `51975391912` passed.
- Merge commit: `da2fd741591cf51437e5a4aaad31624437bb272a`.
- Blocks deletion for loans with repayments or dependent linked transaction records; previews borrower, principal, date, funding source and derived-history impact; uses the audited lending-record mutation path. No bank/Cash posting or financial-rule changes.

## PR #243 — FM-01G consolidated borrower statement and Pool deletion integrity — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/243
- Accepted feature head: `21008a0720c769f7993847fdca802c4f17842cef`; Actions run `51977708191` passed.
- Reconciled feature commit: `0ec818c0c234d7b0b5d66081d896588e29ea478f`; Actions run `51978357169` passed.
- Merge commit: `9120bc05dbb547784380ceab5c5a9ab793a18423`.
- User accepted the feature on iPhone staging. The merged Pages deployment succeeded at `https://db873c05.mymoney-staging.pages.dev`.
- All Borrowers running principal balances are now independent by canonical borrower identity; borrower CSV/PDF rows identify the borrower; Pool funding/adjustment deletion checks the resulting projection across all dates and fails closed for negative/unavailable balances.
- PR #243 was reconciled on top of PR #242, retaining the guarded loan-deletion changes. Production remains untouched.


## FM-01H audit kickoff — 26 December 2026

The user directed transition to FM-01H after FM-01E staging-scope closeout PR #247. The read-only audit/design brief is `docs/FM-01H_INVESTMENTS_WEALTH_AUDIT_DESIGN.md`, based on legacy main SHA `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` and Next staging SHA `3a9d1296dcfc5a619d6e16f1b641ed65f032b107`. This is discovery/design only; no runtime implementation or financial-rule changes are authorised by the audit.


## PR #248 status — 26 December 2026

PR #248 (`docs(fm01h): audit investments, liabilities and wealth`) is open against `staging-next` on branch `docs/fm01h-investments-wealth-audit`. It is documentation-only and records the FM-01H source audit/design kickoff; no runtime implementation or financial-rule change is included. Merge and any post-merge deployment status remain pending; this PR has no application-code test or Pages-deployment claim.


## FM-01H PR history update — 26 December 2026

### PR #248 — FM-01H Investments, Liabilities and Wealth source audit/design — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/248
- Merge commit: `279ce8fd1fbe4c61a36d27883de0681f4b642f30`.
- Documentation-only source audit/design. Records legacy/Next baselines, capability classifications, financial invariants, scenario matrix, H1/H2/H3 sequence, and five approved implementation defaults. No runtime or financial-rule changes.

### PR #249 — FM-01H H1 visible Investments workspace — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/249
- Branch: `feat/fm01h-h1-investment-domain`; base: `staging-next`.
- Final accepted head: `fd8b844f2b3638c7cacad813b530edc15bc3794f`; final PR head after documentation refresh: `0260356b4177647187008c97ff623105c7d01673`.
- Exact-head GitHub Actions run `52041467731` passed TypeScript, ESLint, unit tests, production build and lockfile artifact upload on the application-code head.
- Exact-head isolated Pages deployment `e33c32e7-f67a-4ee0-9c01-b748cf53a58e` succeeded at `https://e33c32e7.mymoney-staging.pages.dev`; synthetic fixtures are available with `?testData=1`.
- User accepted the latest iPhone staging preview (“Passed”) on 27 December 2026.
- Merge commit: `ccbfaa67586ecfff2464e3fc8965bed6b90649e0`.
- Adds the canonical holding/valuation/explicit-contribution/basis-adjustment domain; backward-compatible workspace persistence and audit events; a visible More → Investments workspace; synthetic MF, EPF/PPF and Stock sample holdings; and domain/store/App regression tests.
- H2 Loans & Liabilities and H3 consolidated Wealth UI remain deferred. Merged to `staging-next` only; no production `main`, Worker, D1, OAuth, Drive or real financial data changes.


## PR #250 — FM-01H H2 Loans & Liabilities workspace — merged to staging-next

- PR: https://github.com/Ajay78/mymoney-app/pull/250
- Final PR head: `eb0c978bebe977cd00886712ec6c770d6429c998`; exact-head Actions run `52043883695` passed TypeScript, ESLint, 388 tests, production build and lockfile artifact upload.
- Merge commit: `1fd54ba6f78a7c803e18b76321244b18d54466d6`.
- Merged Pages deployment `78a66d78` succeeded at `https://78a66d78.mymoney-staging.pages.dev`; user iPhone acceptance confirmed on 27 December 2026.
- Delivers integer-paise liability payoff domain, dated balance history and frozen baseline, persisted/audited liability CRUD, Wealth → Loans & Liabilities UI, reciprocal one-to-one Expense reminder association and synthetic linked/unlinked EMI fixtures. No duplicate reminder/transaction or account/Cash posting.
- Staging-only. Production remains untouched.

## PR #251 — FM-01H H3 consolidated Wealth and H3.1 refinement — open, unmerged

- PR: https://github.com/Ajay78/mymoney-app/pull/251
- Branch: `feat/fm01h-h3-wealth-consolidation`; base: `staging-next`.
- Current head at this documentation update: `7c6f7ec9f2192a8741117d6e710ad255223f3904`.
- H3 delivers the read-only net-worth selector across canonical bank/Cash, holdings, manual assets, Personal Lending principal and liabilities; audited Property/Other asset CRUD; explicit broker-cash classification; and double-count/partial-state regression coverage.
- H3.1 adds projection-health completeness, a compact responsive asset-allocation visual and theme-aware review styling. Product-wide modern UX direction is recorded in the roadmap, modernisation plan and H3 design audit.
- CI run `52045684397` exposed a test-fixture issue because the demo fixture intentionally includes legacy review rows; a minimal clean-source test fixture has since replaced that setup. Exact-head CI and Pages verification for the corrected head remain pending.
- User iPhone acceptance and explicit merge approval remain pending.
- No Worker/D1/OAuth/Drive, production `main` or real financial data changes.

## PR #251 — user-directed Wealth redesign follow-up — 27 December 2026

The first H3 Wealth presentation was rejected as complicated and visually plain/documentation-like. The follow-up redesign changes the screen hierarchy and removes Broker Cash from the visible experience. The audited legacy net-worth formula is restored as source-of-truth: Bank/Cash + recorded investment holdings + Personal Lending principal receivables + manual Property/Other assets − liabilities. Investment-type account balances are excluded separately to avoid double counting; no broker classification action or data migration remains. New UI uses a net-worth hero, compact allocation, four asset rows, liabilities summary and progressive disclosure for manual asset maintenance/calculation details. This remains part of open PR #251, staging-only. Exact code-head Actions run 52046752163 passed TypeScript, ESLint, all 392 tests and production build. Exact code-head Cloudflare Pages preview https://10553d44.mymoney-staging.pages.dev/?testData=1&section=wealth deployed successfully for commit f2c5490962d39bb29c13cc7ae3e03fa1c1d2c4d4. User iPhone acceptance and explicit staging merge approval remain pending; no production release is implied.


## PR #249 — FM-01H H1 Investments — merged to staging-next
- Merge commit: `ccbfaa67586ecfff2464e3fc8965bed6b90649e0`; user iPhone staging acceptance recorded before merge.
- Adds canonical holdings, dated manual valuations, explicitly linked contributions, invested-basis adjustments, local persistence/audit history and the Investments workspace.

## PR #250 — FM-01H H2 Loans & Liabilities — merged to staging-next
- Merge commit: `1fd54ba6f78a7c803e18b76321244b18d54466d6`; user iPhone staging acceptance recorded before merge.
- Adds liabilities, payoff estimates, dated balance history and reciprocal recurring-EMI association with synthetic test coverage.

## PR #251 — FM-01H H3 Wealth consolidation and legacy parity — merged to staging-next
- Merge commit: `50fae4191140955ebf228caab5b261d4d994586b`.
- Delivers consolidated net worth, combined Assets list for holdings and manual assets, next-month Upcoming commitments, and corrected Wealth routing. Upcoming commitments remain planning-only and excluded from net worth. No production release is implied.

## PR #252 — app-wide implemented-workspace visual redesign — merged to staging-next
- Merge commit: `ae8f9598aa634db5f420eb880a1461f810b8272d`.
- Applies the cross-workspace design uplift to implemented workspaces; no change to financial source records or calculation contracts is recorded here.

## PR #253 — Calendar dark-mode date readability — merged to staging-next
- Merge commit: `fd7e98c3dd67294ac04cf7a95c84311219ca303e`; user iPhone acceptance recorded before merge.
- Presentation-only contrast refinement.

## PR #254 — Wealth dark-mode semantic contrast — merged to staging-next
- Merge commit: `c3aebc8bd3cbb1a459730dfeeac12e4bc7f29aa6`; user iPhone acceptance recorded before merge.
- Presentation-only warning/error contrast refinement.

## PR #255 — Investments primary-action theme consistency — merged to staging-next
- Merge commit: `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`; user iPhone acceptance recorded before merge.
- Presentation-only shared primary-action theme-token refinement. A separate Cloudflare Worker build failure was reported for the PR head; the Pages preview and frontend verification are separate from Worker deployment. No Worker deployment success is claimed.

## FM-01I — Analytics & Reports audit kickoff — 27 December 2026
- Read-only source comparison: legacy `main` `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`; Next `staging-next` `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`.
- Design brief: `docs/FM-01I_ANALYTICS_REPORTS_AUDIT_DESIGN.md`.
- Reports remains a generic placeholder in Next. Legacy reports and spending analysis have been inventoried, including formulas, category/uncategorised views, six-month trends, alerts, monthly CSV/PDF exports and cross-module double-counting risks.
- This is discovery/design only. No runtime code, financial formula, schema, persistence, backend or production change is included. Next step is user review of open decisions, then a separate implementation PR.


## FM-01J — Settings & Platform — implementation branch opened
- Branch: `feat/fm01j-settings-workspace`, based on current `staging-next`.
- Adds shared topbar Settings gear, dedicated Settings workspace, Light/Dark/System preference and device-local persistence. Existing More → Settings & Backups remains.
- Backup/restore controls and full Data Health/Audit/Corrections are not implemented in this slice; no destructive actions, backend integrations or production changes.
- Exact-head Cloudflare Pages build passed (TypeScript + Vite production build) and isolated preview deployed successfully at `https://98ba1c8b.mymoney-next-staging.pages.dev/?section=settings&testData=1`. ESLint/unit tests were not run; user iPhone acceptance remains pending. Merge is not implied.


### FM-01J interaction refinement (27 December 2026)
- Refined the header gear as a clear toggle: opens Settings from any page and closes it on a second tap, returning to the page from which Settings was opened.
- Appearance is now collapsed by default and expands on demand; the selected Light/Dark/System choice remains visible in the collapsed row.
- Refined the gear artwork, active state, rotation feedback, focus treatment and compact mobile sizing. No new bottom tab; More entry remains.
- Validation of this refinement and its isolated preview is pending; prior intermediate preview is not the acceptance build.


## PR #257 — Reports and Spending Analysis conflict reconciliation (27 December 2026)
- Reconciled the Reports implementation onto the current `staging-next` baseline, preserving the merged Settings workspace.
- Preserved the current documentation baseline rather than replacing newer PR #256/#258 documentation with stale copies.
- Reports modules, navigation, and app coverage are integrated as a staging-only change; merge is conditional on exact-head verification and preview deployment.


## PR #257 — Reports and Spending Analysis conflict reconciliation (27 December 2026)
- Reconciled the Reports implementation onto the current `staging-next` baseline, preserving the merged Settings workspace.
- Preserved the current documentation baseline rather than replacing newer PR #256/#258 documentation with stale copies.
- Reports modules, navigation, and app coverage are integrated as a staging-only change; merge is conditional on exact-head verification and preview deployment.


## FM-01K — Interactive navigation icon refresh (27 December 2026)
- Started after PRs #257 and #258 were merged into `staging-next`.
- Scope: shared outlined SVG icons across desktop/mobile navigation, consistent active state, hover/focus/pressed interaction, accessible labels and reduced-motion handling.
- Validation and isolated preview pending.


### PR #259 — FM-01K More-menu icon consistency follow-up (27 December 2026)
- Extended the shared `NavIcon` component to every More-menu shortcut, replacing mixed glyphs while preserving accessible button names and route behaviour.
- Added matching icon-container hover/focus/pressed states and reduced-motion handling; reused the outlined icon in the generic module placeholder.
- Added a regression test asserting all ten More shortcuts render outlined SVG icons and that Reports still opens correctly.
- Updated roadmap and feature register. This is a follow-up to the existing open PR #259; no merge or production action is authorised by this change.


### FM-01K More menu icon extension (27 December 2026)
- Extended PR #259 to cover the ten More shortcut cards and module workspace identity icon using the shared NavIcon component.
- Added compact outlined treatment and matching hover, focus-visible, pressed/tap and reduced-motion states. Existing labels, routes and layout preserved.
- Added regression test for all ten More shortcuts and shortcut navigation. Updated staging preview and exact-head CI are pending; PR remains open and unmerged pending iPhone review and explicit merge approval.


## PR #260 — FM-01J consolidated Data Health, Audit and safe data portability (27 December 2026)

- Opened as one draft PR against `staging-next` on branch `feat/fm01j-platform-data-safety-bulk`, based on staging commit `982cc83f8401b01e129dd69461fe173478f12308`.
- Adds read-only integrity checks across canonical account, transaction, lending, planning, recurring/payment, investment, wealth and audit collections; restores legacy one-time/recurring payment reminder checks.
- Review decisions (Data Health, duplicate pairs) and workspace restore are recorded in the existing audit stream. Findings navigate to their owning workspace; source financial records are not automatically changed.
- Adds versioned local JSON export and schema/integrity-validated import preview, followed by explicit whole-workspace replacement. Valid restore can recover malformed local browser storage.
- Keeps the existing Settings appearance selector and global gear. Public staging is synthetic-only.
- Legacy source audit: `main` `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`, `index.html` lines 2203–2215 (Data Health/Settings), 3586–3684 (health checks/navigation), 3690–3692 (local JSON export/import), and 2235–2350 (Google Drive integration).
- Google Drive integration, OAuth, Worker/D1/API, legacy JSON migration and production data are explicitly excluded pending independent isolation and migration approval.
- Current validation: implementation underway; exact-head CI, Pages preview and iPhone review pending. Draft/open/unmerged; do not merge without the user's explicit approval.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


### PR #260 — iPhone review usability correction — 27 December 2026
- User reported that Settings showed only Export local data and Choose backup file, and Data Health appeared empty.
- Root cause: local restore is intentionally file-picker driven (preview is conditional on selecting a valid JSON file), while the detailed synthetic fixture loader was discoverable only from More; the baseline test workspace can legitimately have no findings.
- Corrected in the same PR: surface the staging-only synthetic data loader in Data Health, keep all seven health groups visible with explicit per-group zero states/counts, and clarify the iOS Files restore flow and conditional preview.
- Latest code commits: 17a2d7d722514bcf9b136bdacda846d3d12644bb and b4e85321d7b76d909cb1a968238caea96f3b5dbd. Exact-head CI and refreshed Pages deployment pending; device acceptance remains pending. PR #260 stays open/unmerged.


### FM-01J corrected Data Health preview — 27 December 2026
- Latest code commit 3fbb6da6e371f5a649a044b80064341878b17b6e passed the dedicated Cloudflare Pages build and deployment: https://52226e3e.mymoney-next-staging.pages.dev (deployment 52226e3e-9c4a-4432-be3b-db4aebeeeb62).
- The earlier code commit b4e85321d7b76d909cb1a968238caea96f3b5dbd passed GitHub Actions workflow 52073555820 (TypeScript, ESLint, unit tests and production build). The later record-count UI refinement has a successful exact-commit Pages build; a separate GitHub Actions run for that exact commit was not exposed.
- Corrected preview now exposes Load sample data / Reset sample data at the top of Data Health, keeps all seven categories visible, and shows record counts alongside finding counts. Settings explains the iOS Files picker restore flow.
- iPhone review remains pending. PR #260 remains open/unmerged; production remains untouched.


## PR #260 — FM-01J Data Health, Audit & Safe Data Portability — merged to staging-next

- User iPhone acceptance: **Passed**.
- Squash merge commit: `8b7ee5db49237b93274aece5f8c9bfedfd71436a`.
- Corrected preview used for acceptance: `https://52226e3e.mymoney-next-staging.pages.dev/?section=datahealth&testData=1`.
- Includes seven-group read-only Data Health checks, record/finding counts and empty states, auditable review decisions, local current-schema JSON export/validated restore, and clear iOS Files picker instructions.
- Full frontend verification passed on code commit `b4e85321d7b76d909cb1a968238caea96f3b5dbd` (workflow `52073555820`); latest record-count refinement `3fbb6da6e371f5a649a044b80064341878b17b6e` passed its exact-commit Pages build/deployment. A separate full Actions run for that refinement was not exposed.
- Production `main`, Pages, Worker, D1, OAuth, Drive and real financial data remain untouched. Google Drive/legacy migration are not included.

## FM-01K — Integration & Release readiness audit kickoff — 27 December 2026

- Documentation-only branch `docs/fm01k-integration-release-readiness`; new audit `FM-01K_INTEGRATION_RELEASE_READINESS_AUDIT.md`.
- Live checks: `mymoney-next-staging` Pages has production deployments disabled and preview deployments enabled; Cloudflare Access API reports Access is not enabled; `mymoney-next-staging-api` returns HTTP 503; dedicated staging D1 `mymoney-staging-db` reports zero tables.
- Reviewed frontend entrypoint/build configuration: no service-worker registration or manifest link in the reviewed entrypoint; PWA/offline behaviour is not verified.
- No infrastructure or application code changes, no release, and no production action.
- User review is needed on public synthetic-preview exposure, whether backend integration stays deferred, PWA/offline requirement, and future legacy migration/Drive scope.


### FM-01K Stage 1/2 follow-up — 27 December 2026
- Confirmed user decision: public synthetic-only previews remain; no Cloudflare Access changes.
- Exact merged staging SHA `8b7ee5db49237b93274aece5f8c9bfedfd71436a` has successful `mymoney-next-staging` Pages deployment (`95fe25d2`). The full GitHub Actions frontend suite was not freshly dispatched on this SHA; do not mark it passed.
- The independent `mymoney-app` Workers Builds run failed. Logs identify `npx wrangler preview` from the repository root and missing preview D1 config; shared `wrangler.jsonc` declares production resources. No suggested preview ID was copied, and no Worker/config/resource changed.
- User confirmed legacy-first preservation: keep original legacy app/data untouched, create and verify a separate complete copy, redesign UI separately. Migration/overwrite remains gated.
- PR #261 remains draft/open/unmerged; updated audit evidence is in `FM-01K_INTEGRATION_RELEASE_READINESS_AUDIT.md`.


## FM-01K — backup and migration PR reconciliation (27 December 2026)

PRs #262 (local backup foundation), #263 (remote backup architecture) and #264 (legacy-to-Next migration map) are being consolidated on integration/fm01k-backup-migration-reconcile against the post-#261 staging-next baseline. The integration preserves the local recovery implementation and all three distinct design documents while reconciling shared roadmap/register/history appendices. This checkpoint is not a merge or a claim that checks have passed. Remote backup remains design-only; migration remains mapping-only. No private source backup, production service, legacy Worker/D1/OAuth/Drive resource or production branch is changed.


## 10. FM-01K backup/migration integration closeout — 27 December 2026

| PR | Final disposition | Detail |
|---:|---|---|
| #261 | Merged | Integration and release-readiness audit; merge commit c1f0ff33dd9592834cdc5a1dd07f60867844ccf2. |
| #262 | Closed, superseded | Local IndexedDB recovery implementation and Settings UI were carried into #265 without changing their accepted behaviour. |
| #263 | Closed, superseded | Remote backup architecture document preserved in #265; provider/authentication/Drive connection remain deferred. |
| #264 | Closed, superseded | Legacy-to-Next migration map preserved in #265; no importer or real-data migration was implemented. |
| #265 | Merged | Consolidated integration; merge commit 79b83fe8a6c8f924952392a72a0412f28cb47cca. |

Exact-head GitHub Actions run 52082170439 passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages deployment for the merged staging commit succeeded at https://a897c972.mymoney-next-staging.pages.dev. This is staging-only. Production main and all legacy backup services remain unchanged. The local checkpoint implementation is same-device recovery, not off-device backup. Next: exact field-level legacy/Next schema inventory, pure deterministic mapper, synthetic fixtures and private dry-run financial reconciliation before any import. Remote backup remains gated until migration acceptance.


## FM-01K — field-level schema audit checkpoint (27 December 2026)

Added FM-01K_FIELD_LEVEL_SCHEMA_AUDIT.md after inspecting the frozen legacy index.html model and current Next domain/store contracts. It records exact source fields, target fields, existing typed adapters, unsupported metadata, unresolved audit entity aliases and one-effect dependencies. This is a documentation checkpoint only. The current Next workspace restore remains Next-schema-only; no legacy importer or personal-data import is implemented.


## FM-01K — deterministic migration candidate (27 December 2026)

PR #267 now contains the first pure legacy-to-Next migration candidate converter, supporting synthetic fixtures and field validation. It preserves the original source object in a returned archive, rejects sub-paise values and unsupported mappings, and keeps `canImport` disabled. Exact-head Actions run 52083543161 passed TypeScript, ESLint, 419 tests and production build. Pages preview succeeded at https://4df87e93.mymoney-next-staging.pages.dev (commit 559e474c6d0e4220bc1107a884607f71624cb8ce). This remains staging-only; no private backup was used, no import occurred and no production/legacy service was modified.


### FM-01K — local-only dry-run UI checkpoint (27 December 2026)

The existing PR #267 was extended (no new PR) with a Settings panel for local-only legacy JSON dry runs. It reads the chosen file in browser memory, shows source collection counts and conversion issues, and clears the result on request. It does not upload, persist, checkpoint, restore, or import. The staging warning says synthetic data only; personal financial backups must not be selected in the public preview. Exact-head CI and Pages deployment for `348a023d0eea15fd3e2d6645a719e4fe076d7110` are pending. Import remains disabled.

## FM-01K — local dry-run and one-effect projection (27 December 2026)

PR #267 adds the first Settings local-only legacy JSON dry run, plus projected account and Lending Pool balances from the existing pure projection engine. The file is parsed in browser memory; no upload, persistence, recovery checkpoint, workspace mutation, restore or import occurs. Linked repayment interest must match exactly one nested repayment and duplicate linked income is blocked. Exact-head Actions run 52084818001 passed TypeScript, ESLint, 421 tests across 44 files and production build. Pages preview succeeded at https://6400646f.mymoney-next-staging.pages.dev (commit 04948aa5093a1fcac248b700f6427bbdd2d4069d). This remains a projection, not an external statement reconciliation. Further Pool/Cash source-pair fixtures and iPhone review remain before merge. No production or legacy service changed.


### FM-01K — expanded synthetic reconciliation fixtures (27 December 2026)

Added synthetic end-to-end dry-run fixtures for Lending Pool source pairing (account funding, principal lent, principal/interest repaid, Pool adjustments) and historical Cash include/exclude treatment around the Cash Wallet opening date. Expected balances are asserted in minor units, and the fixture verifies that the linked Pool interest Income is not posted a second time. Exact-head CI and Pages deployment for the new test commit are pending; no importer, real backup, cloud connection or production/legacy service change is included.


### FM-01K — repayment ownership integrity gate (27 December 2026)

Tightened linked repayment validation: a transaction's `lendingLoanId` and `lendingRepaymentId` must identify a repayment nested under that exact loan, not merely a repayment with a matching ID somewhere in the backup. Repayment IDs are also checked for uniqueness across loans. Added a synthetic wrong-parent regression fixture. This is a fail-closed migration diagnostic; no financial records are changed. Exact-head CI and Pages deployment are pending. Import remains disabled; production and legacy services remain untouched.


### FM-01K historical review integrity follow-up (27 December 2026)
- Duplicate-review pair keys are parsed only in explicitly supported two-ID forms and both transaction IDs must exist in the same source backup; opaque, malformed, self-pairs and dangling pairs block the candidate.
- Data Health review targets are checked against the corresponding migrated collection. Null targets remain valid; malformed, unsupported collection aliases and dangling record IDs block the candidate rather than being silently retained.
- Added synthetic regression tests for dangling duplicate pairs, dangling Data Health targets, and valid historical references.
- Candidate remains non-importable (`canImport: false`). No upload, workspace write, import, cloud connection, legacy service or production resource is touched.
- Exact-head CI and updated Pages deployment are pending.


### FM-01K — Cash review identity and recurring occurrence reference gate (27 December 2026)

- Cash review keys and IDs are now required to be unique. Deterministic IDs for ID-less reviews are checked against all explicit IDs before candidate acceptance; duplicate keys, duplicate IDs and generated-ID collisions block the candidate.
- Recurring occurrence links now validate every entry in the supported `transactionIds` array (or the legacy singular `transactionId` form). Dangling and repeated transaction references block the candidate.
- Added synthetic tests for valid array links, dangling array links, duplicate Cash review keys, duplicate explicit IDs and generated-ID collisions.
- This remains a pure dry-run diagnostic. `canImport` remains false; no personal backup, workspace write, cloud connection, production or legacy service is involved. Exact-head CI and staging preview are pending.


### FM-01K — Lending Pool observation and review identity audit (27 December 2026)

- The legacy source includes a singular `lendingPoolOpeningBalance` record and a `lendingPoolReconciliations` collection. The converter now validates and preserves both instead of silently replacing them with `null` and an empty array.
- The opening balance is supplied to the pure Pool projection and its effective date participates in the projection horizon. Reconciliation rows remain observations only and never create postings.
- Added the exact legacy audit alias `lending_pool_opening_balance`.
- Data Health review keys must be unique. Recurring occurrence records that provide both singular and plural transaction-link fields must express the same single link; conflicting aliases block the candidate.
- Synthetic regression tests cover opening balance, reconciliation preservation, duplicate review keys, conflicting link aliases and the legacy audit alias. `canImport` remains false; no personal backup, workspace write, import, cloud connection, production or legacy service change is included.


## PR #270 — FM-01K liability migration integrity (27 December 2026)
- Adds reciprocal one-to-one liability/recurring-template reference checks and nested historical liability balance snapshot ID/non-negative amount validation.
- Adds synthetic regression fixtures; no import, local workspace write, cloud or production/legacy service change.
- Exact-head CI and Pages preview are required; iPhone review before merge.


## PR #270 follow-up — payment link completeness (27 December 2026)
- Rejects paid commitments without an existing transaction link and malformed singular recurring occurrence transaction IDs.
- Adds synthetic regression coverage; dry-run only and import remains disabled.


### FM-01K consolidated audit follow-up (27 December 2026)

- Added non-negative financial amount validation for asset, liability/baseline, investment, budget, goal, recurring, commitment, lending, Lending Pool and cash-adjustment fields. Legitimately signed reconciliation differences and transaction direction semantics are not rewritten.
- Required source liability rate and remaining term; missing values are no longer silently converted to 0% and zero months. Optional extra-payment fields retain their documented zero default.
- Validates optional transaction links to recurring templates, occurrences and commitments, plus both sides of liability/reminder links. Present malformed or dangling references block candidate acceptance.
- Added synthetic regression tests. Import remains disabled; this is still a dry-run candidate only.


## FM-01K consolidated audit and release-readiness checkpoint — 27 December 2026

**Verified on exact PR head `f0cf9c9acd444d2f10646bf03092230aa3e5009d`:** GitHub Actions run #1221 passed TypeScript, ESLint, all 445 unit tests across 44 files, production build and lockfile artifact review. The matching `mymoney-next-staging` Pages deployment completed successfully. This is automated verification, not iPhone acceptance.

**Still open; not represented as completed:**
- Full interactive browser regression has not been demonstrated by the unit/jsdom suite; the user must review the exact preview on iPhone before merge.
- The Next app currently has no PWA manifest/service-worker assets in `frontend-next/public`, and its Vite config has no PWA plugin. The root-level manifest and `sw.js` belong to the preserved legacy app and are not evidence of Next offline support.
- The legacy Worker build/configuration check remains a separate unresolved staging issue: its configuration references the legacy D1 binding and does not yet provide an isolated preview database configuration. No Worker deployment or D1 mutation is authorized or performed.
- Rollback rehearsal and source-backup integrity rehearsal remain unperformed. The frozen legacy source and backup path remain untouched.
- Migration import remains deliberately disabled (`canImport=false)); no atomic importer, pre-import export or rollback mechanism is being enabled by this PR.

**Guardrails:** synthetic fixtures only; public staging only; no personal backup upload/restore, Google OAuth/Drive, Worker deployment, D1 changes, production merge or legacy service modification.


### FM-01K audit additions — normalized identity and lending metadata (27 December 2026)

- Repeated explicit IDs inside the legacy `recurring` collection now block conversion; a row already represented in `recurringTemplates` remains a deliberate compatibility skip.
- Duplicate-review decisions now require unique normalized transaction pairs; reversed pair order is treated as the same pair.
- Loan monthly interest rates and repayment elapsed-interest metadata are validated before projection (non-negative finite rate; elapsed months in half-month increments).
- Synthetic tests cover each case. The audit remains dry-run only and import remains disabled.


### Exact-head verification update — 27 December 2026

The consolidated audit commit `3909a0a2973988ef7e8dfc81da13e8ad4eb371fe` passed GitHub Actions run #1223: TypeScript, ESLint, **448 tests across 44 files**, production build and generated lockfile artifact review. The matching `mymoney-next-staging` Pages deployment is in progress; the preview URL is not considered ready until Cloudflare reports the deploy stage successful. This automated check does not replace iPhone review.


## PR #278 — FM-01K Phase 2 passkey browser client and route gate (27 December 2026)

- Added browser WebAuthn adapter, same-origin /auth/* API client, standalone passkey login/enrollment/recovery panel and focused API contract tests.
- The panel remains source-only and is not mounted in the main app. The API client uses relative paths, same-origin credentials and no-store caching; no Pages-to-Worker route is configured.
- Worker auth/workspace route modules remain disconnected. worker-next/src/index.js still returns HTTP 503 for every route. New tests cover auth/workspace route denial even when synthetic D1/auth environment bindings are passed; the test binding throws if touched.
- Exact commit 7c24565c3dd1e87819301d1d5022644770f3d7b7 passed frontend workflow #52104482462 (typecheck, ESLint, tests, production build) and Worker workflow #52104482465 (Worker/D1 tests and no-binding Wrangler dry run).
- Fail-closed regression test commit 0a5cd9c352d500dcc56f2cf4e0af0afa32c2022d was followed by documentation updates. Source/test tree d5cf4ed6cfa0c704ef5674d4e931ee16766a7064 passed frontend workflow #52104808075 and Worker workflow #52104808043. Subsequent commits through 1e063feff08b799d3d05b8e378478b133af7bced changed documentation only.
- No physical iPhone passkey ceremony, same-origin routing, staging privacy/access acceptance, D1 migration, bootstrap provisioning, Worker deployment or production change is claimed. The staging preview remains synthetic-only; no personal financial data should be entered.
- Detailed status and gates: docs/FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md.


## PR #278 — same-origin Pages Functions proxy foundation (27 December 2026)

- Added Pages Functions routes for /auth/* and /api/workspaces/* and a shared Service Binding proxy named MY_MONEY_API.
- Proxy is fail-closed unless the environment is explicitly staging, the configured stable HTTPS origin is exact and matches the request, and the service binding exists. It rejects cross-origin requests and preview hostname mismatches; no public Worker URL or production fallback exists.
- Added tests for missing binding, environment/origin mismatch, cross-origin denial, malformed origin, route allowlisting, original Request forwarding and safe upstream failure. Pages Functions are included in frontend TypeScript checks.
- Exact code head 79b0db0b11475166196663dfa27cc6b40e8481bd passed frontend workflow #52105364870 and Worker workflow #52105364781.
- No Cloudflare binding, environment variable, secret, Worker route, D1 migration or deployment was configured. Live service-binding request/IP/rate-limit behaviour remains an acceptance gate; staging previews remain synthetic-only.
- Detailed implementation and remaining gates: docs/FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md.


## PR #278 — protected workspace browser client (27 December 2026)

- Added a typed same-origin workspace snapshot and atomic-mutation client.
- Reads use relative API paths, same-origin credentials and no-store caching. Mutations include the CSRF cookie token, expected workspace revision, changes and idempotency key; malformed requests are rejected client-side.
- Client snapshot types match the Worker response contract. The client is not wired to the browser-local store or app modules.
- Exact code head ee354d8dc0d1cb684a010abe3402d7ca5054dacf passed frontend workflow #52105915257 (48 files / 470 tests, typecheck, ESLint, production build) and Worker workflow #52105915218.
- No live D1 API, route enablement, migration application, secret provisioning or production change.


Read-only Cloudflare topology review (27 December 2026): the staging Worker remains non-public on workers.dev and no incoming Pages Service Binding was reported. The Pages project recognizes Functions, has production deployments disabled, previews enabled for all branches, and no configured environment variables in the project response. No Cloudflare configuration changed. Treat previews as public/synthetic-only until access protection is evidenced; proxy activation remains blocked pending explicit review.


## FM-01K workspace sync PR merge reconciliation — 27 December 2026

The four authenticated workspace sync PRs have now been merged to `staging-next` in dependency order. Merge commits were used (not squash) so each stacked branch retained its original ancestry and shared changes were not replayed as duplicate patches.

| PR | Scope | Exact source head | Merge commit | Pre-merge verification |
|---|---|---|---|---|
| #280 | Frontend workspace snapshot adapter and revision-aware mutation builder | `3e312a61f06abea8b54a484d85390ec62a0670dd` | `0d0f7165b537afb72d59f7d7af95b12db86d7c38` | Frontend run `52117418726` passed |
| #281 | Authenticated workspace discovery endpoint/client | `4f4d361d7faadbc8bfbf4130b3684c55db7d7a3d` | `a304cab27cbc1237f01a4b83a10fdb131a0a63fc` | Frontend `52112323614`, Worker `52112323665` passed |
| #282 | Atomic workspace settings and D1 migration 0007 | `6c83ad978616a2284f77c8a1fa6ba82f9e0145dc` | `ea68ff4a9faa97101a9d81da1ce9559cae40730f` | Frontend `52116077165`, Worker `52116077073` passed |
| #283 | Connected authenticated hydration, atomic sync, encrypted offline queue and conflict resolution | `20357c60936b2ae96d74bde91664a21a28e36145` | `37c7e2f13363ad64d12ce24bf0be1df9f724dff5` | Frontend `52118694457`, Worker `52118694604` passed |

All four GitHub PR records were verified closed/merged after the sequence. No unresolved review threads were present before merge. The exact-head CI included TypeScript, ESLint, unit tests, production build, Worker safety/D1 migration tests and staging dry-run bundles.

**Post-merge boundary:** The source code is merged; this does not assert that migration 0007 or a new Worker deployment has happened. A read-only check of the dedicated staging D1 still showed only migrations 0001–0006. Migration 0007, live stable-origin browser verification, iPhone sync acceptance, PWA shell, legacy import/reconciliation and rollback rehearsal remain open. No real financial records were imported; production and legacy remain untouched.


### Post-merge integration correction — 27 December 2026

- The first Pages builds from the combined merge branch exposed a duplicate `SyncCollection` type import in `frontend-next/src/auth/workspace-sync.test.ts`. This was a real integration defect not caught by the pre-merge PR workflow results.
- Removed the duplicate import in staging commit `891b3ef23b46da6f0a821c7d40286eb75ad71fdd`.
- Cloudflare Pages Preview deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` completed both build and deploy successfully for that exact commit and updated the stable staging alias.
- This is frontend build verification only. D1 migration 0007 remains unapplied; live browser API and iPhone sync acceptance remain open.



## FM-01K follow-up PR reconciliation — 27 December 2026

| PR | Scope | Exact head | State / evidence |
|---|---|---|---|
| #285 | Recovery-code rotation and sync conflict regression tests | `0060f2fe06417588b2d02e8ccb5be3ea392bed75` | Open draft; Worker run `52127893983` and frontend run `52127894093` passed. Not merged. |
| #286 | Protected server audit-history read API and Audit History integration | `dd29650dc787cff26a22dcae511a53d0c9035aaa` | Merged to `staging-next` as `09dd30badf9d8dd9d86b042b7008d584ce2ad979`; Worker run `52129404772` and frontend run `52129404783` passed. |
| #287 | Migration dry-run manifest, source fingerprint and verified local rollback checkpoints | Branch `fm01k-migration-safety` | Implementation in progress; staging-only source changes; CI pending at PR creation. |

PR #286 does not change schema or D1 data; audit reads are bounded, same-origin and session-protected. The Cloudflare preview comment for the old shared legacy Worker reported a failed, not-deployed build; it did not deploy to production. The dedicated Next staging Worker is managed only by its staging workflow.

Migration 0007 was subsequently applied to the dedicated staging D1 (not production), with a pre-migration time-travel bookmark; seven migrations and 10 triggers were verified. User iPhone sync acceptance passed for the listed session, online/offline, refresh, edit/delete and private Safari cases. Competing multi-session conflict remains unverified.

PR #287 is deliberately a dry-run/recovery-safety milestone only. It does not enable legacy import, remote D1 bulk writes, production changes or use of the personal legacy backup in public preview.


### Production icon promotion — 28 December 2026

- Staging PR #318 added the dashboard-brand iOS touch icon and favicon metadata. Exact-head frontend verification passed (TypeScript, ESLint, unit tests and production build); merged to `staging-next` as `a977e6f16c6f60268637e68501a8d75301cb5c5e`.
- User explicitly approved promotion. A separate production-only PR is being prepared against `main`; it contains only the icon asset, HTML icon metadata and this release documentation. No staging branch bulk merge, Worker, D1, authentication, or financial-data changes are included.


## PR #346–#348 and documentation reconciliation — 29 December 2026

| PR | Scope | Result on main | Merge commit |
|---|---|---|---|
| #346 | Granular device/server workspace conflict resolution | Merged | `9209bf693025d6837430a07378eb37f4047cf7b5` |
| #347 | Fix granular conflict-resolution runtime error | Merged | `5e98818e166c56bae22afc6909a10bc2ee4b20bd` |
| #348 | Clean Settings after legacy migration; clarify local export/recovery semantics | Merged | `910be90f073b9edd752fcd7a4a3c622a6642169b` |

The production Pages workflow for PR #348's merge commit completed successfully (run `52447587376`). This is build/deployment evidence, not a replacement for device-level acceptance of conflict-choice persistence, retry and server read-back. The user subsequently instructed that sync development be paused because it is nearly complete and working as expected. No additional sync feature or refactoring work should proceed unless a confirmed defect or data-safety issue is found.

The 29 December documentation tree comparison found 81 Markdown files on main and 80 on staging-next. The sole identified missing Markdown path on staging-next was `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md`. The staging-next branch was at `baa1703ffd447af1fe49f3840d892ed5c8b522c8` and main at `910be90f073b9edd752fcd7a4a3c622a6642169b` at audit time. Since branch histories are diverged, documentation reconciliation must follow the controlled workflow rather than a blind merge.

Legacy V1 documentation is retained as historical/reference documentation. It is not removed from the repository or confused with current Next operational guidance.
