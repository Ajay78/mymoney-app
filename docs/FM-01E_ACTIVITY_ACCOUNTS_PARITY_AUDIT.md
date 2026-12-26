# FM-01E Activity & Accounts — source-level parity audit

**Audit date:** 24 December 2026  
**Status:** Source comparison completed; documentation proposal only  
**Target branch:** `staging-next`  
**Audit branch:** `audit/fm01e-activity-accounts-parity-2026-12-24`  
**Production boundary:** No changes to `main`, production data, Worker, D1, OAuth, Google Drive, or Cloudflare infrastructure.

## 1. Exact source baseline

| Source | Ref / SHA | Purpose |
|---|---|---|
| Legacy application | `main` — `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` | Functional reference |
| Legacy frontend | `index.html` blob `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f` | Actual legacy browser application (3,907 lines) |
| Legacy Worker | `src/index.js` blob `9f82b9df3fe30ca968aa3ca56c30431fc8787fe2` | Backup/OAuth API only; not the frontend |
| Next application | `staging-next` — `b3086f67f6d7f8ce6d28219a94032f445beffbfa` | Current implementation after PR #190 |
| Next workspace | `frontend-next/src/transactions/TransactionsWorkspace.tsx` blob `1e652d0d609ab5b85af74523a1f0c59909e3eb63` | Current integrated Activity / Accounts routes |
| Next store | `frontend-next/src/transactions/store.ts` | Synthetic browser-local workspace envelope |

The legacy frontend is embedded in the root `index.html`; the Worker in `src/index.js` is not an adequate substitute for that source. The audit inspected the live legacy UI, commands, data-health and account-balance functions, plus the Next workspace, ledger, store, adapters, projections and tests.

PR #190 is merged to `staging-next` as merge commit `b3086f67f6d7f8ce6d28219a94032f445beffbfa`. The current open-PR list was empty at audit time. Production `main` remains at the SHA above.

## 2. Scope and method

Compared legacy and Next behaviour for:
- Account creation, editing, listing, detail, deletion, balance, Cash Wallet and reconciliation.
- Transaction creation, editing, deletion, details, categories, payment modes, filters, period handling and linked records.
- Date-effective balance rules, historical and unlinked Cash treatment, Lending/Pool effects and account-reference safeguards.
- Audit, Data Health, exports, import/backup contracts and dependencies on Recurring and Personal Lending.

Classification:
- **Preserve:** existing user-visible capability or financial/data behaviour must remain.
- **Improve:** preserve the behaviour while improving UX or implementation.
- **New:** additional capability, not a legacy parity gap.
- **Change:** requires explicit user approval and a recorded decision.
- **Deferred:** only with a documented reason, dependency/revisit milestone and acceptance.

## 3. Capability comparison

| Area | Legacy capability | Current Next evidence | Classification / status |
|---|---|---|---|
| Activity summaries | Period income, expense and investment totals | Canonical summaries exclude future-dated records and transfers; income/expense cards open the matching Activity filter; selected periods show prior-period amounts and percentage change | **Preserve / Improve**; smart insights implementation in current Activity batch, acceptance pending |
| Activity period and filters | All/month/custom range; search; type; account; category; min/max amount; clear filters | Adds Today/This week/This month/Last month shortcuts, multi-category selection, Cash Wallet vs bank/other-account source filter, and amount-aware search while retaining custom ranges and existing filters | **Preserve / Improve**; smart filters implementation in current Activity batch, acceptance pending. UPI/card-specific filters are not represented because the current transaction contract stores only Account/Cash payment source. |
| Activity timeline | Newest-first transaction timeline with details, edit and delete | Ordinary transaction list, expandable details, edit/delete | **Preserve / Partial**; linked Lending events are absent |
| Lending activity | Lending principal-out and principal-repayment events appear in Activity and account history; searchable/filterable as Personal Lending | Next Activity filters only Income, Expense, Investment and Transfer transaction records | **Preserve / Missing**; depends on canonical Lending integration |
| Transaction capture | Income, Expense, Investment, Transfer; category, amount, date, description, payment mode, source/destination account and notes | Equivalent ordinary transaction form exists | **Preserve / Implemented** for supported ordinary records |
| Linked recurring transaction lifecycle | Linked recurring transaction edits retain required type/account constraints and update occurrence state; linked deletion updates occurrence state | Next transaction model has recurring link fields, but workspace store has no recurring template/occurrence collections and does not implement the lifecycle | **Preserve / Missing**; coordinate with FM-01F |
| Transaction exports | Legacy report/export contracts and complete JSON backup are separate from the Activity list | No equivalent full JSON import/export in the Next workspace; reports/backup are outside this workspace | **Preserve / Deferred to FM-01I/FM-01J**, not permission to omit |
| Account creation | Bank/institution, custom bank, nickname, account type, purpose, opening balance; Cash Wallet has an opening date | Add-account form supports bank/custom bank, account type, purpose, opening balance/date and notes | **Preserve / Implemented** for current synthetic workspace contract |
| Account editing | Name, purpose and notes; bank/type/opening identity remain fixed | Equivalent edit scope | **Preserve / Implemented** |
| Account overview | Total balance, account count/purpose context, grouped account cards | Total balance first; bank/other and Cash Wallet split; Add account immediately after | **Improve / Implemented** hierarchy; count/purpose context is not fully carried over |
| Account details | Current/opening balance, type, purpose, notes, recent activity, Cash adjustment and reconciliation history | Expandable account details, Cash adjustment, reconciliation history and ordinary transaction activity | **Preserve / Partial**; Lending events and complete balance breakdown are missing |
| Account deletion | Blocks deletion when transactions or Lending loans/repayments reference the account | Blocks only when ordinary transactions reference the account | **Preserve / Incomplete safety guard**; Lending references are not checked |
| Cash adjustments | Separate auditable physical-cash increases/decreases with date and reason | Create Cash adjustment with date/reason and negative-balance check; separate from income/expense | **Preserve / Partial**; full historical parity and lifecycle regression still required |
| Account reconciliation | Dated comparison with preview, calculation breakdown, history and no mutation of source transactions/balance | Dated snapshot and history exist; calculation currently uses ordinary ledger plus Cash adjustments | **Preserve / Partial**; current balance calculation omits integrated Lending/Pool effects and full legacy breakdown |
| Historical unlinked Cash | Data Health detects unlinked Cash transactions and repayments; user chooses a wallet and Link only / Link and include, or leaves intentionally unlinked; linked interest is updated consistently; decision is audited | Adapters/projection understand optional Cash treatment, but no equivalent review/link workflow or review decisions are present in the workspace | **Preserve / Missing**; high-priority compatibility blocker |
| Date-effective balance safeguards | Legacy balance calculations use dated activity and operation-specific rules | DEC-050 warning/confirmation exists for Expense, Investment and Transfer; D3 projection/assessment is available | **Preserve / Partial integration**; retain existing rules and validate all linked/historical cases |
| Audit history | Readable before/after changes, reason, older-entry paging and CSV export | Workspace audit log and AuditHistory component exist for supported workspace entities | **Preserve / Partial**; verify complete entity coverage, rollback and export parity |
| Data Health | Duplicate/reference/date/amount findings, navigation to records, review state, historical Cash review | No equivalent complete FM-01E Data Health workflow in the Activity/Accounts workspace | **Preserve / Missing**; do not silently repair records |
| Backup/import compatibility | Full legacy JSON backup contains all collections, unknown top-level fields and linked records; import replaces after confirmation | Versioned synthetic-only browser-local store; no legacy importer/exporter | **Preserve / Deferred to FM-01J**; never load real legacy data into this staging store |

## 4. Confirmed implementation and compatibility gaps

### 4.1 Account deletion references — current collections guarded; future modules pending

PR #192's lossless-contract/reference-registry work is merged into staging-next through PR #195. The current removeAccount path calls the pure findAccountReferences registry with transactions (both source and transfer destination), Cash adjustments, reconciliation snapshots, Lending loans and nested repayments, and Account-funded Lending Pool contributions. It blocks deletion and leaves all records unchanged when references exist.

Draft PR #197 additionally passes the new cashLegacyReviews collection into the same guard, so a retained historical Cash decision cannot leave a stale wallet reference if its source record is later removed. The registry already defines Recurring-template and payment-commitment adapters, but those collections are not yet live in the Next workspace; wire them when their canonical modules are integrated. No reassignment, archival or cascade deletion is introduced.

### 4.2 Historical unlinked Cash review — implemented on draft PR #197; acceptance pending

Legacy Data Health identifies Cash transactions and repayments with no wallet reference. The preserved choices are Link only (exclude the historical balance effect), Link and include (include it under the existing Cash opening-date rules), or Leave unlinked. Repayment linking must update its linked interest Income record with the same wallet/treatment and must not create a duplicate income event.

Draft PR #197 adds the Data Health review queue, explicit wallet selection, treatment choice, date-aware before/after balance preview, retained review decisions and readable Audit History labels. The store command updates a repayment, its linked interest transaction and the review/audit records in one storage commit; a failed storage write publishes none of those changes. The new additive cashLegacyReviews collection defaults to empty when absent in older workspace envelopes. The existing balanceAffecting=false flag remains authoritative and is not overridden by a Cash treatment choice; the UI explains when that flag means the balance will not move.

Exact-head automated checks and isolated Pages deployment are being verified on PR #197. Interactive browser and iPhone acceptance remain pending; this draft is not merged and does not authorise real-data migration.

### 4.3 Unified account balance projection — integrated; full surface parity remains open

PR #195 carries PR #194's deriveWorkspaceAccountBalances read model into the merged staging-next baseline. Account overview/current balances and the date-specific balance used by reconciliation preview now compose the approved D3 account-posting and Lending/Pool projections with ordinary transactions, Cash adjustments, Lending loan/repayment movements, Pool funding/adjustments and Pool opening balance. Reconciliation snapshots remain observations, never posting inputs. The selector is read-only and does not persist a second ledger.

The remaining gap is not the core account overview projection: account-detail history and Activity still need complete Lending principal event presentation without double counting linked interest; projection issue presentation and full differential comparison of every legacy balance/reconciliation breakdown also remain open. Do not mark FM-01E-02 complete from the selector integration alone.

### 4.4 Lossless optional/null workspace contract — implemented for the documented fields

PR #192, integrated through PR #195, updates the Next Account/Transaction contracts and version-1 store validation to preserve absent/null transaction account links and absent/null Cash opening dates. Unknown source properties, account types and historical transaction kinds are retained rather than coerced. Unknown historical transaction kinds follow the exact legacy non-Income/non-Transfer outflow treatment and are flagged for review; new transaction creation still rejects unsupported kinds.

This closes the previously documented representation mismatch for these fields in the synthetic workspace. It does not provide a legacy JSON importer, schema migration, real-data adapter pipeline or approval to load real financial data into staging.

### 4.5 Linked Activity and Recurring dependencies remain incomplete

Legacy Activity includes Lending principal events and account detail history includes linked Lending events. Legacy recurring-linked transactions update their occurrence state on edit/delete and protect scheduled amount/type/account constraints. Next Activity currently renders ordinary transactions only; the Next store has Lending/Pool collections but no recurring templates/occurrences. Transaction link fields alone do not complete these workflows.

**Required:** integrate Lending events from canonical Lending records without double counting linked interest Income. Coordinate recurring-linked lifecycle with FM-01F and preserve the existing linked-record edit/delete rules.

### 4.6 Audit, Data Health and exports are not interchangeable

Draft PR #197 extends the Next audit log to retain historical Cash link/review decisions and the associated transaction/repayment/linked-interest before-and-after changes. This is still not full legacy Data Health parity: duplicate, missing-reference, malformed-date/amount findings, safe correction navigation and broader review-state workflows remain open. Full transaction/report export parity and complete JSON backup/restore are separate contracts; backup/import remains FM-01J and reports remain FM-01I.

## 5. Recommended dependency-aware implementation sequence

This sequence does not reorder FM-01E–FM-01K or approve a financial-rule change.

1. FM-01E-01 — Lossless workspace contracts and reference registry. Implemented for documented optional/null fields and unknown source fields in PR #192, integrated through PR #195. No legacy import/migration is included.
2. FM-01E-02 — Canonical account balance/read-model integration. Core selector integrated through PR #195. Complete Activity/account-detail event parity, issue presentation and differential legacy breakdown tests remain open.
3. FM-01E-03 — Account deletion safeguards. Current live transaction/Cash/reconciliation/Lending/Pool references are guarded by the registry in PR #192/#195; draft PR #197 adds historical Cash review wallet references. Recurring/payment-commitment adapters await those canonical collections.
4. FM-01E-04 — Historical Cash review command and UI. Implemented on draft PR #197: Link only, Link and include, Leave unlinked, repayment/linked-interest atomicity, balance preview, audit and rollback. Merge and user staging acceptance are pending.
5. FM-01E-05 — Linked Activity and account detail events. Add Lending principal events and preserve linked-interest classification; add recurring-linked events/lifecycle only when FM-01F canonical records are integrated.
6. FM-01E-06 — Audit/Data Health and export parity closeout. Reconcile all supported audit entities, broader Data Health findings/review and export contracts. Full backup/import remains FM-01J; reports remain FM-01I. Maintain explicit cross-module regression coverage.

Each implementation slice requires a separate staging PR, exact-head checks, synthetic-only Pages preview, documentation reconciliation and explicit user merge approval. No production changes or real-data migration.

## 6. Acceptance test matrix additions

- Account deletion is blocked by an ordinary transaction, transfer destination, Lending loan, Lending repayment, and each later-integrated Recurring/liability reference.
- Historical Cash transaction: unlinked → link only; unlinked → link and include; intentionally unlinked; already-linked/stale review; invalid/missing wallet; rollback on storage failure.
- Historical Cash repayment: same three decisions; linked interest Income updated atomically with matching wallet/treatment; no duplicate interest posting.
- Account balance and reconciliation: opening date, ordinary transactions, Cash adjustment, Cash include/exclude, Lending principal, Pool funding, repayment, future-dated activity, same-day date bucket, malformed and undated source records.
- Activity: Lending principal events included once; linked interest remains Income exactly once; filters/search/period apply consistently; no transfer double count.
- Recurring-linked transaction: edit/delete preserves template and occurrence consistency, payment cap and linked transaction restrictions.
- Lossless adapter/store round trip: null/absent optional fields, unknown properties, malformed dates/amounts and original raw records survive without guessed values.
- Storage failure: every multi-record command either commits all related source/audit changes or restores the original snapshot.

## 7. Explicit boundaries and decisions

- No change to financial rules or approved DEC-050 semantics.
- No removal or silent deferral of legacy capabilities.
- No real personal data, legacy backup import, production API, Worker, D1, OAuth, Google Drive, Cloudflare configuration or production `main` changes.
- No schema/data migration or production cutover.
- Full legacy backup/import remains a separately gated FM-01J responsibility.
- Reports and cross-module analytics remain governed by FM-01I.
- New features or financial-rule changes require separate user approval and decision-log entries.

## 8. Audit conclusion

PR #190 delivered the initial Activity summary and Accounts hierarchy. PR #192 and PR #195 subsequently integrated the lossless workspace contract, current-source account-reference safeguards, unified account-balance projection, synthetic test workspace and Personal Lending/shared-shell integration into staging-next. Draft PR #197 adds the historical Cash review workflow and extends account-deletion references to its review-decision collection. FM-01E remains incomplete: linked Lending Activity/account-detail events, recurring lifecycle, broader Data Health, export parity, full differential legacy testing and cross-module/device acceptance remain open. No production resource or real financial data is changed by these staging-only slices.

## 9. FM-01E-01 implementation checkpoint — 24 December 2026

Implementation has started on `feat/fm01e-01-lossless-contracts-reference-registry`, based on the merged PR #191 staging baseline. The current slice:
- Extends the Next workspace Account/Transaction shapes to retain nullable/missing legacy opening dates and account references, unknown account types/kinds and unknown source properties.
- Relaxes the version-1 staging envelope validator only for these documented legacy-compatible cases; it does not migrate or rewrite existing local data.
- Keeps unknown historical transaction kinds visible; they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. Ordinary transaction creation rejects unsupported kinds and accounts with unknown type or missing/invalid opening date.
- Preserves unknown existing transaction properties when an ordinary transaction is edited.
- Adds a pure account-reference registry covering transactions (both transfer legs), Cash adjustments, reconciliation snapshots, Lending loan and nested repayment references, Account-sourced Pool funds, recurring templates, payment commitments and historical Cash review wallet links.
- Integrates deletion protection for the currently available workspace collections (transactions, Cash adjustments, reconciliations, Lending loans/repayments and Account-sourced Pool funds).

At the PR #192 checkpoint, the registry's Recurring, payment-commitment and historical Cash review adapters were tested as pure inputs but were not yet live workspace collections. Subsequent draft PR #197 wires the cashLegacyReviews collection into the workspace and account-deletion guard. Recurring and payment-commitment collections still await their canonical modules. Account deletion remains a blocking workflow; no reassignment, archival or cascade deletion is introduced.

Added tests cover nullable/absent fields, unknown record properties/types, preservation during edit, unknown-kind non-posting, registry discovery and deletion's current supported references. Final exact-head CI passed at `3bd8923c8f6a712e68f29848ee690550393484aa` (run `51576804274`): TypeScript, ESLint, unit tests and production build. Cloudflare Pages reported a successful preview at commit `f5ae0cfb5436680c6fbc4cb2aae5636f1b3525cf`; this is not the final PR head, so a current-head visual preview is not yet verified. No real data, production, schema migration or financial rule change.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## Follow-up implementation audit — PRs #192–#194 — 24 December 2026

**PR state verified from GitHub:** PR #192 is open/unmerged at head `64ffea4034f15e62fe8cf4c45065821bf72f8528` (exact-head CI run `51578053654` passed). PR #193 is open/unmerged at head `a158cd076d5f4d9d72d247502f93c849f693cfa6`, stacked on #192; its latest source-code head `fc711b04d5c9dd2ab2eb89684417e327d3980cce` passed run `51580038558`. PR #194 is a new draft stacked on #192, currently head `8d4dbb36535dafbd0a4c9196dd346a9b35701fac`; exact-head checks are in progress. None is merged.

PR #194 introduces the first workspace integration of the D3 account and Lending/Pool projections through a common read-only selector. It is a partial FM-01E-02 implementation, not a closeout. It updates account overview balance calculation and the date-specific balance used by reconciliation preview. The selector adapts existing workspace records and does not persist postings or accept reconciliation snapshots as inputs.

**Historical PR reconciliation:** PRs #174 (pure Lending/Pool projection) and #175 (Personal Lending/Pool workspace integration) were merged to `staging-next` on 24 December 2026. PRs #187, #188, #190 and #191 were also merged to `staging-next`; PR #190 delivers Activity summaries and Accounts hierarchy, and #191 documents the parity gaps. PR #192/#193/#194 remain open and unmerged. Production `main` remains separate and untouched by these staging branches.

**Required correction before acceptance:** PR #192's description/docs say unknown historical transaction kinds do not post; `account-postings.ts` currently treats an unknown non-Income/non-Transfer kind as a legacy outflow. These statements conflict. Record the intended behaviour against the exact legacy source, then align code, tests, DECISION_LOG and feature documentation. Do not resolve this by assumption.

PR #194 has not yet completed exact-head CI, correct-project `mymoney-next-staging` deployment, manual iPhone acceptance, or full differential testing against the legacy oracle. Historical Cash review, Lending/Pool edge cases, issue presentation and other parity gaps remain open.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


## Synthetic parity-validation workspace — 24 December 2026

PR #193's deterministic synthetic fixture and isolated `?testData=1` workspace have been consolidated into the PR #194 account-balance branch. The test namespace is separate from normal staging storage, and confirmation-gated load/reset is available only on allowlisted local/staging hosts. PR #194's reactive Activity/Accounts subscription and balance projection remain authoritative; the overlapping earlier PR #193 subscription patch was not copied over them. The fixture supports manual and automated parity checks but does not implement or close any listed parity gap. Exact-head verification and iPhone review remain pending.


## Consolidated branch verification update — 24 December 2026

The current consolidated source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102` (TypeScript, ESLint, all unit tests and production build). This includes the unified account-balance projection, legacy unknown-kind outflow/review regression and synthetic test-workspace isolation. The result does not close the listed FM-01E parity gaps. Current-head isolated Pages preview and user iPhone review remain pending.


## 10. Current FM-01E staging checkpoint — PRs #192, #195 and draft #197 — 24 December 2026

PR #192 and PR #195 are merged into staging-next in dependency order (merge commits 39613380edc098d0777a113adf08a962a85bb6df and 9e34d75468788c8579ef8eb4c6447d7888aec7f9). PR #193 and #194 were closed as superseded with their useful changes carried into #195. The user confirmed the merged staging app is working. Production main remains untouched.

Draft PR #197 (feat/fm01e-04-historical-cash-review) implements FM-01E-04 and is not merged. Automated verification, exact-head Pages deployment, the synthetic test workspace and manual user review are separate acceptance gates. Static page extraction confirmed the new Data Health section is rendered, but interactive browser/iPhone checks were not completed in this session. Do not mark FM-01E-04 or FM-01E complete until the draft is merged and user acceptance is recorded.


## Superseding staging checkpoint — PRs #197 and #198 — 24 December 2026

PR #197 (FM-01E-04 historical Cash review) is merged into `staging-next` as `8b6628d985e4a86b58a7ef536c26d7fb147632c9`. Both Cloudflare Pages projects deployed successfully from that merge, and the user confirmed the staging app works. Historical Cash review is therefore integrated; this does not close all FM-01E parity requirements.

Draft PR #198 (`feat/fm01e-05-linked-activity-events`) begins FM-01E-05. It derives Activity/account-detail principal events from the existing `deriveLendingPoolProjection` account postings rather than creating a second ledger. Account/Cash principal lent and repaid are distinct Lending events; Lending Pool movements remain in the Pool view; linked interest remains the existing Income transaction and is not duplicated. Search, period/custom dates, type, account, category and amount filters are applied to Lending events. Account details expose the five most recent principal movements. Entries are read-only in Activity and remain managed by Personal Lending.

The current PR #198 code includes synthetic tests for Account and Cash principal movements, Pool exclusion, interest non-duplication, balance-affecting flags and as-of dates. Exact-head CI and the correct isolated `mymoney-next-staging` preview are still pending. PR #198 is draft/open/unmerged. Manual iPhone review and differential acceptance remain required. Recurring-linked lifecycle remains dependent on FM-01F; broader Data Health/export parity and full FM-01E closeout remain open.

This checkpoint supersedes earlier statements in this audit that PR #197 was draft/unmerged. Production `main`, real financial data, Worker/D1, OAuth and Drive backup remain untouched.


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


## Superseding staging checkpoint — 25 December 2026

- PR #197 (FM-01E-04 historical Cash review) and PR #198 (FM-01E-05 Lending Activity/account-detail principal events and Cash Wallet funding correction) are both merged into `staging-next`. The user confirmed the post-merge staging check passed. The latest merged commit is `0499a759128066e3898c3b29b49dd09356d2d2aa`; its isolated `mymoney-next-staging` preview deployed successfully at `https://0e132c7a.mymoney-next-staging.pages.dev`. Production `main` remains untouched.
- PR #198's exact implementation head `3d6fcc44af7380c000123adbad0195c4b808c6f7` passed Actions run `51717180480` (TypeScript, ESLint, unit tests and production build). The post-merge preview build/deploy also succeeded. The user's “Passed” confirms their staging check, but no broader fixture-by-fixture/device matrix is inferred.
- A follow-up FM-01E-02 slice is in progress on `feat/fm01e-02-projection-issue-visibility`: preserve projection issue code/field/account context through the workspace read model and display account-associated balance review warnings in Account Details. It is presentation/diagnostics only; no balance formula, date rule, source record, or financial rule changes. Exact-head CI, preview and user acceptance are not yet verified.
- Remaining FM-01E work includes full differential legacy-oracle coverage and transparent balance/reconciliation breakdown parity; complete cross-surface/device regression; Recurring-linked lifecycle integration when FM-01F canonical records exist; broader duplicate/reference/date/amount Data Health; and report/export parity governed by FM-01I. Full backup/import remains FM-01J.
- Keep FM-01E In Progress. Do not begin FM-01F solely because PR #198 merged. Do not change production `main`, Worker, D1, OAuth, Drive, production Pages or real financial data.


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

The final PR head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed GitHub Actions run `51767907587`: TypeScript typecheck, ESLint, full unit tests and production build all succeeded. The exact same commit deployed successfully to the isolated `mymoney-staging` Pages project at https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). The earlier failed run exposed incorrect test expectations/fixture setup; these were corrected in the final head. No application source or financial behaviour changed. User iPhone/device review remains pending; PR #203 remains draft/open/unmerged. Browser automation has not been claimed as passed. Production `main`, Worker, D1, OAuth, Drive, API, production configuration and real financial data remain untouched.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E-09 account-deletion reference-safety regression — 25 December 2026

The current Next account deletion command continues to use the pure `findAccountReferences` registry and blocks deletion before confirmation whenever a live workspace record refers to the account. This slice adds workspace-level regression coverage for the live reference families that previously had registry-only coverage: transfer destination, physical Cash adjustment, reconciliation snapshot, Lending loan funding account, nested Lending repayment destination, Account-funded Lending Pool contribution, and retained historical Cash review wallet reference. The existing ordinary transaction-reference guard and unused-account confirmation remain covered. A negative control confirms that a Cash-sourced Pool contribution does not falsely count as a Cash Wallet account reference. Tests assert that blocked deletion does not remove the account; no reference is reassigned, archived, cascaded or mutated.

The reference registry also contains Recurring-template and payment-commitment adapters, but these are not live collections in the Next workspace and are not passed by the current deletion UI. The legacy `deleteItem('accounts')` guard on `main` likewise checks ordinary transactions and Lending loans/repayments, not recurring templates or one-time payment commitments. These are explicit unresolved reference-safety gaps until canonical Next collections and linked-module workflows exist; do not claim they are covered by this test slice. This PR is test-only and changes no financial calculation, data schema, persisted data, or deletion policy. FM-01E remains In Progress and FM-01F remains blocked pending all remaining parity gates.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## PR #208 and PR #209 merge reconciliation — 25 December 2026

PR #208 (documentation reconciliation for PR #207) was merged into `staging-next` as `aab3963687bc313be5d7848f03acc7818bbb1839`; its final head was `ad7b3c5efaff89fd5f21be4748f3bcf98c2e5e01`. It reconciles the six product-direction documents and records the PR #207 merge and the product transformation guardrails.

PR #209 (FM-01E-10 Activity/Lending workspace integration test) was merged into `staging-next` as `50ab6c27f2ddfb8720b281d83443c74a9e3dc448`; its final head was `db34c998bf3e69cbc5f6fc5be22d0d432a9dc7a6`. It adds a synthetic workspace integration test proving Lending principal lent/repaid events appear in Activity, linked interest Income appears exactly once as ordinary Income, source-record details are exposed, and Lending type/account/minimum-amount filters apply. This is test-only: no runtime implementation, financial rule, schema, persisted data or production resource changed.

Exact-head frontend CI passed TypeScript typecheck, ESLint, unit tests and production build. Both exact-head Pages deployments succeeded: `https://1441dfe5.mymoney-next-staging.pages.dev` and `https://4588da29.mymoney-staging.pages.dev`. Two unrelated Cloudflare Workers Builds checks failed for separate Worker services; they are not frontend CI or Pages failures, and no Worker code was changed. The user explicitly directed both PRs to be merged; no separate “Passed” staging-acceptance statement was received for PR #209, so this reconciliation does not claim one.

This closes the focused FM-01E-10 Activity/Lending integration-test gap only. Continue the broader cross-surface/device regression and all remaining accepted/deferred parity gates. FM-01E remains **In Progress**; FM-01F remains gated. PR #208 was documentation-only. Production `main`, Worker, D1, OAuth, Drive, production configuration and real financial data remain untouched.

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


### 4.8 Activity filters and period insights — current staging enhancement batch

The Activity enhancement batch keeps the existing transaction and account contracts unchanged. It adds quick date ranges, multi-category selection, a Cash Wallet versus bank/other-account source filter, amount-aware search, tappable Income/Expenses summary cards, and comparison against the immediately preceding equivalent period (calendar-month comparisons for month selections). Summary totals continue to ignore list filters, exclude future-dated records, and exclude transfers. The source filter intentionally does not invent UPI/card/bank-transfer distinctions that are not stored in the current payment-source contract. GitHub Actions passed on feature head `5b6cbad` (typecheck, ESLint, 258 tests across 25 files and production build), and the exact-head Next Pages preview deployed successfully. User iPhone staging acceptance remains pending; do not merge until accepted.


## PR #228 — Transaction entry convenience — 25 December 2026

The Add transaction form now reuses the last successfully saved payment mode and a valid source account for the next entry during the current workspace session. The source is checked against the selected mode before reuse: Cash mode can select only the Cash Wallet, while Account mode excludes Cash Wallet. If the remembered source is no longer available or is incompatible, the first valid source for the mode is used. This is a non-financial form convenience; edit flows continue to load the original transaction values and all existing transaction validation, DEC-050 balance assessment and account posting logic remain unchanged. Automated validation and user staging acceptance are pending.

## PR #229 — Duplicate transaction entry — 25 December 2026

Ordinary supported Activity transactions can be duplicated into a new draft. The draft copies kind, amount, description, category, account source/destination and notes, but uses today's date and has no existing transaction ID. The original remains unchanged unless the user separately edits it. The Duplicate action is unavailable for linked/system-managed entries, unsupported historical transaction kinds, or entries without a compatible source account. Saving uses the normal transaction pipeline, including date-effective balance assessment and confirmation; this feature does not bypass or change financial rules. Validation and user acceptance pending.

## Transaction duplicate-entry warning — implementation note

The ordinary Activity Add/Edit form now checks for an existing record with the same type, amount, date, source/destination accounts, payment mode and normalized description. A match produces a clear, non-blocking warning and changes the submit action to Save anyway. The user can correct the draft or explicitly continue when repeated transactions are intentional. Editing does not match against itself; linked/system-managed records are excluded; changed draft details clear the warning. No record is auto-merged/deleted and no financial rules or transaction schema are changed. PR #230 passed CI and exact-head staging, was accepted on iPhone and merged to staging-next.


## PR #231 — consolidated Activity productivity batch — 25 December 2026

The feature branch groups related everyday Activity improvements in one delivery: recent search reuse (session-only), richer transaction details, multi-select for visible eligible ordinary transactions, same-kind-only bulk category correction, confirmed bulk deletion and CSV export for selected records. Bulk writes go through the existing shared transaction store, preserving per-record audit diffs. Bulk category changes exclude Transfers; transfers may be exported or deleted after confirmation. Lending principal, linked/system-managed and unsupported historical records are excluded from all bulk operations. Search remains compatible with the existing amount range/date/category/account/payment-source filters. No new transaction schema or balance algorithm is introduced. Split transactions are deferred pending a parent/child accounting contract; recurring recognition waits for FM-01F; merchant insights/category suggestions wait for reliable source metadata. CI and exact-head staging passed; user accepted and the PR was merged into staging-next.


## Optional split expenses — PR #232 — in progress

An expense can optionally carry two or more category allocations under one transaction. The parent amount remains the sole balance posting; allocation amounts are validated in integer paise to total the payment exactly. Edit and Duplicate retain the allocations. Activity search/category filters and details, account movement details and selected CSV export surface the allocation breakdown. Bulk category changes are not offered when selected records include split expenses. Ordinary expenses remain single-category and unchanged. No separate child transactions are created. Category allocation aggregation in future Budgets/Analytics is intentionally deferred to FM-01F/FM-01I; no budget/report parity is claimed by this PR. CI, exact-head staging and user acceptance pending.


PR #232 UX refinement: expense category choices are grouped for faster selection, with two additive categories; legacy labels are retained. Split allocations are unique by normalized category name, start blank, and display exact remaining amount. Activity uses a neutral split-category count and exposes the actual breakdown in details. Mobile Activity row columns now explicitly accommodate selection checkbox, kind icon, description and amount.

## PR #232 delivery and PR #233 cross-surface verification — 26 December 2026

PR #232 is merged into `staging-next` at `14992d67c3fa1b55e24417e33e3bce87645a6076`. It implements optional receipt-oriented category allocations on one Expense parent record, validates exact totals in paise, posts the parent amount once, preserves allocations on edit/duplicate, surfaces them in Activity/Account Details/selected CSV, and protects split records from bulk category flattening. Exact-head Actions run `51890294680` passed, the user accepted the exact PR-head iPhone preview, and the merge-commit Pages deployment `https://8eab1e2c.mymoney-next-staging.pages.dev` succeeded. This does not deliver Budgets/Reports allocation aggregation; those remain FM-01F/FM-01I work.

PR #233 adds cross-surface regression coverage for split edit/duplicate lifecycle, Activity and Account Details disclosure, and one-time parent balance posting. It is test-only unless a regression exposes an implementation defect. FM-01E remains In Progress; full cross-surface/device acceptance and other previously recorded closeout gates remain open.

## FM-01E-14 — effective-date oracle coverage (26 December 2026)

The prior differential suite compared selected end-of-period snapshots. PR #234 adds a table-driven boundary matrix over 15 as-of dates for a bank account and Cash Wallet, comparing every breakdown component to the independent D1 legacy oracle. The synthetic fixture covers same-day inclusion, Cash opening-date activation, explicit pre-opening include/exclude treatment, both transfer legs, Lending principal/repayments, Pool funding, Cash adjustments, invalid dates and future-dated records. This strengthens the legacy differential gate but does not by itself close FM-01E or authorise FM-01F. No runtime or financial-rule changes are intended.


**Approved exceptions retained:** this matrix compares the independent D1 oracle only for scenarios where exact legacy equality is the contract. The DEC-054 atomic treatment of pre-opening Cash transfers and PR #198 Cash Wallet-funded Lending Pool contribution debit/credit are intentionally covered by their dedicated tests and are not redefined by this matrix.


## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.
 
## FM-01E-15 — mixed-ledger cross-surface regression (26 December 2026)

A focused integration regression is added for the same synthetic ledger being represented consistently across Account Overview, Account Details, dated reconciliation and Activity. The scenario combines an ordinary expense, linked Lending principal disbursement and repayment, the linked interest Income record, an account-funded Lending Pool contribution, and a separate physical-Cash adjustment.

The expected Primary savings balance is asserted against the known staging fixture baseline and the independently specified movements; the Cash Wallet adjustment is checked separately. The test also verifies that:
- Account Details exposes the same canonical balance and the principal/Pool breakdown components.
- Account movement history contains each Lending principal/Pool event once.
- Reconciliation preview and its saved immutable snapshot use the same date-effective account balance and do not alter that balance.
- Activity contains the ordinary expense, linked interest Income exactly once, and the read-only Lending principal/Pool events.
- Cash adjustment changes only the Cash Wallet, not the bank account.

This is regression coverage only. It does not change runtime behaviour, posting formulas, DEC-050/DEC-054, the Cash Wallet model, Pool rules, source records, persistence, or any production resource. Full Data Health remains deferred until dependent modules are deployed. PR #235 remains parked and is not part of this work.


## Current FM-01E status reconciliation — 26 December 2026 (supersedes earlier pending checkpoints)

The following delivery statuses supersede older historical notes in this audit:
- PR #197's historical Cash review work was integrated through PR #198 and its follow-on staging work; it is not a pending draft. The user has explicitly deferred expansion of full Data Health until dependent modules are deployed. Do not reopen or broaden Data Health as part of this closeout.
- PRs #203–#234 are merged to `staging-next`, including Activity/Account Details improvements, split-expense implementation and lifecycle coverage (#232–#233), and the 15-date × 2-account D1 differential matrix (#234).
- PR #235 was closed without merge by agreement and is excluded from the active plan.
- PR #236 was accepted on iPhone and merged to `staging-next` at `706141f4172475264412970a0dc420a35b9c99eb`. Its exact merge-commit Next Pages deployment succeeded at `https://d4d6f1b0.mymoney-next-staging.pages.dev`.

PR #236 verifies one synthetic mixed ledger across Account Overview, Account Details, reconciliation preview/saved history and Activity, including ordinary expense, Lending principal lent/repaid, linked interest once, account-funded Pool contribution and separate Cash adjustment. CI passed on exact PR head `5b052767b4de1a5c96aea4b0bf62a2b07b43adbf`; user device acceptance was given before merge.

A follow-on regression now verifies that a saved reconciliation snapshot remains unchanged when later ledger activity changes the live account balance. Reconciliation remains an observation, never a posting or a retroactively recalculated record. This test-only extension does not change financial rules or runtime behaviour.

Current remaining FM-01E closeout gates are limited to explicit review/acceptance of any still-uncovered legacy edge cases and documentation reconciliation. Recurring-linked lifecycle belongs with FM-01F canonical collections; budget allocation aggregation belongs to FM-01F; reports/analytics to FM-01I; full backup/import to FM-01J. These dependencies are not reasons to invent substitute collections or expand this batch. FM-01E remains In Progress until its remaining gates are closed or explicitly deferred. FM-01F remains gated. Production `main`, Worker, D1, OAuth, Drive, configuration and real financial data remain untouched.


## FM-01E closeout decision — accepted deferrals and dependency handoff (26 December 2026)

The user explicitly accepted the following remaining FM-01E items as dependency-based deferrals and authorised the start of FM-01F. This supersedes prior statements in this audit that FM-01F remains blocked solely pending these items:

- Recurring-template and payment-commitment canonical collections, linked transaction lifecycle and account-reference integration move to FM-01F.
- Full Data Health/Audit/Corrections, including payment/recurring findings and the complete linked-reference inventory, remains held until all applicable modules and record families exist; one coherent delivery is assigned to FM-01J.
- Full Reports PDF/CSV and cross-module analytics are assigned to FM-01I.
- Full backup/import/restore parity is assigned to FM-01J.
- Split-expense category allocation aggregation is assigned to FM-01F for budget actuals; broader report aggregation remains FM-01I.

FM-01E remains **In Progress**, not Completed. The accepted deferrals are not a waiver of financial correctness, preservation of historical data, or the existing merged staging acceptance evidence. Do not resume full Data Health early, do not create substitute recurring/payment collections outside FM-01F, and do not change any financial rule without a separate approved decision.

FM-01F begins with the legacy audit and design in [FM-01F Budgets, Goals & Recurring Design](FM-01F_BUDGETS_GOALS_RECURRING_DESIGN.md). The baseline records and behaviours are documented there; implementation and staging acceptance remain separate gates.


## FM-01E staging-scope closeout reconciliation — 26 December 2026

**Disposition: staging implementation scope reconciled; programme status remains In Progress pending the separately gated production/release programme.** This entry supersedes older checkpoints that still list already-delivered work as pending or say FM-01F is blocked.

### Delivered and verified on staging-next

- **Lossless contracts, derived account projections and account safeguards:** PRs #192/#195 and follow-up projection slices #199/#200; account deletion uses the shared reference registry.
- **Historical Cash review:** PR #197, including explicit Link only / Link and include / Leave unlinked choices, linked-interest consistency, preview, audit and atomic persistence.
- **Lending Activity/account history:** PR #198 and follow-up integration/regression slices #209/#211/#214/#215. Principal movements are read-only events; linked interest remains its one existing Income transaction.
- **Account diagnostics and breakdown:** projection issue visibility and component-level Account Details/reconciliation breakdown are merged. Reconciliation snapshots remain immutable observations.
- **Activity and account workflows:** merged usability, filter, search, history, transaction productivity and optional split-expense allocation work through PR #232.
- **Regression baseline:** legacy-oracle date matrix and cross-surface checks are merged through PRs #233/#234/#236/#237. PR #236 covers a mixed ledger across Account Overview, Account Details, reconciliation and Activity; PR #237 protects saved reconciliation immutability.
- **Recurring/payment dependency handoff:** FM-01F canonical templates, occurrences and payment commitments now exist on staging. `findAccountReferences` receives all three collections in `TransactionsWorkspace.removeAccount`; `recordPlannedPayment`, `linkExistingRecurringInvestment` and `removePlannedPayment` keep linked transactions and occurrence/payment state together, with explicit no-duplicate-posting behaviour.

### Accepted deferrals and exclusions

- Full Data Health/Audit/Corrections, including payment/recurring findings and the complete linked-reference review experience, remains assigned to **FM-01J** as one coherent delivery. Do not reopen it piecemeal in FM-01E.
- Full Reports PDF/CSV and cross-module analytics remain assigned to **FM-01I**.
- Full backup/restore and legacy JSON import parity remain assigned to **FM-01J**.
- Optional duplicate-candidate direct-delete UX proposed by PR #235 was closed unmerged and is not part of the staging baseline; it is not a blocker under the accepted FM-01J Data Health deferral.
- No financial rule, posting formula, source-of-truth contract or production boundary is changed by this closeout.

### Evidence and limitations

- Current integration branch at audit: `staging-next`, baseline `bc721eba21ab41d785b382ab6c332b07dd06b339`.
- PR #236 merge: `706141f4172475264412970a0dc420a35b9c99eb`; user staging acceptance and exact-head checks/deployment are recorded in the PR and module history.
- PR #237 merge: `ea2f91fc4255b83d8ddce0802403fd928554d474`; reconciliation snapshot immutability regression and documentation reconciliation.
- PR #246 is the latest docs-only merge at the baseline above; it reconciles FM-01G history and does not change FM-01E runtime code.
- PR #235 is closed unmerged; it must not be counted as delivered.
- The staging workspace remains synthetic/browser-local. No real financial data, production `main`, production Pages, Worker, D1, OAuth, Drive or Cloudflare production configuration was changed.
- This is **not** a production completion declaration. The Feature Register's Completed definition requires merge to `main` and release/acceptance gates; FM-01E therefore remains In Progress at programme level.

### Handoff

FM-01E's staging contracts are stable for dependent modules. The next module-design/audit step is **FM-01H Investments & Wealth**, following the accepted FM-01F and FM-01G staging work. Keep all implementation staging-first and synthetic-only; no production release is implied.
