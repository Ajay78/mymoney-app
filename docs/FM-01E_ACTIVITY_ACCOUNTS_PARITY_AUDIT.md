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
| Activity summaries | Period income, expense and investment totals | Canonical workspace summaries; future-dated entries and transfers excluded | **Preserve / Implemented** in PR #190 |
| Activity period and filters | All/month/custom range; search; type; account; category; min/max amount; clear filters | Equivalent core controls exist, with custom date range and collapsed filter panel | **Preserve / Implemented** for ordinary transactions |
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

### 4.1 Account deletion omits Lending references

Legacy `deleteItem('accounts', id)` checks both ordinary transaction references and `lendingLoans[].accountId` / `lendingLoans[].repayments[].accountId` before deletion (legacy `index.html`, around line 3402). Next `removeAccount` checks only `transactions[].accountId` and `toAccountId` (Next workspace around lines 221–228). The current guard is therefore weaker than legacy behaviour.

**Required:** centralise an account-reference registry/assessment and include every supported source collection before deletion. At minimum include transactions, Lending loans and repayments, and later Recurring/liability references when those source collections are integrated. Block deletion with a clear explanation and navigation to dependent records. No automatic reassignment or deletion.

### 4.2 Historical unlinked Cash workflow is absent

Legacy Data Health identifies Cash transactions and repayments with no wallet reference. The user can link only, link and include the historical balance effect, or intentionally leave unlinked. Repayment linking also updates its linked interest Income and writes an audit event. Next has loss-preserving adapter fields and projection rules for `cashBalanceTreatment`, but no UI/command to review, link, retain the choice or record the corresponding review state.

**Required:** implement as an explicit, previewed, atomic command with before/after balance, linked-interest handling, audit history and rollback tests. Preserve the user's existing link-only versus link-and-include distinction. Do not infer a wallet or treatment.

### 4.3 The displayed account balance is not yet the complete domain projection

Next `TransactionsWorkspace.balanceOn` currently composes `ledger.accountBalance` with Cash adjustments. The ordinary ledger helper applies opening-date filtering and ordinary transaction signs, but it does not itself compose the D3 account-posting projection with all historical Cash treatment and Lending/Pool effects. The legacy account balance/reconciliation breakdown includes Lending principal lent/repaid and account-funded Lending Pool movements where applicable.

**Required:** integrate the already-approved pure domain projections as the single read model for account balances and reconciliation previews. Do not create a second posting source, duplicate financial calculations, or change source records. Keep actual/current and date-effective projected balances clearly distinguished. Validate Cash include/exclude, Lending/Pool, future dates and malformed/undated records against the D1 reference oracle.

### 4.4 Historical unlinked records are not representable in the current workspace contract

The D2 adapter intentionally preserves an absent/null legacy transaction `accountId` and retains raw source fields. However, the current Next `Transaction` interface and store validator require a string `accountId`. This means a legacy unlinked Cash transaction cannot yet be represented as a valid workspace transaction without a deliberate lossless contract adjustment.

Similarly, the D2 Account adapter allows a blank/missing opening date to be represented as null, while the current workspace Account contract requires a string. Do not coerce these cases to a guessed account, date or zero. The source adapters are not yet integrated as the canonical persisted workspace representation.

**Required:** make the workspace record contract lossless for documented legacy optional/null cases before any future import or migration. Keep the current synthetic-only boundary; this is not approval for real-data migration.

### 4.5 Linked Activity and Recurring dependencies remain incomplete

Legacy Activity includes Lending principal events and account detail history includes linked Lending events. Legacy recurring-linked transactions update their occurrence state on edit/delete and protect scheduled amount/type/account constraints. Next Activity currently renders ordinary transactions only; the Next store has Lending/Pool collections but no recurring templates/occurrences. Transaction link fields alone do not complete these workflows.

**Required:** integrate Lending events from canonical Lending records without double counting linked interest Income. Coordinate recurring-linked lifecycle with FM-01F and preserve the existing linked-record edit/delete rules.

### 4.6 Audit, Data Health and exports are not interchangeable

The current Next audit log is a useful foundation, but it does not replace the legacy Data Health review workflow, historical Cash decisions, full transaction/report exports or complete JSON backup/restore. Keep each contract distinct and assign the owning delivery milestone. No export should be described as a restorable backup unless it contains the complete required source collections and metadata.

## 5. Recommended dependency-aware implementation sequence

This sequence does not reorder FM-01E–FM-01K or approve a financial-rule change.

1. **FM-01E-01 — Lossless workspace contracts and reference registry.** Reconcile optional/null legacy fields, raw unknown-field retention and source-reference discovery. Add tests for unlinked Cash, blank opening dates, unknown fields, duplicate IDs and dependent-record discovery. Synthetic fixtures only.
2. **FM-01E-02 — Canonical account balance/read-model integration.** Compose ordinary account, Cash adjustment, Lending and Pool effects using the approved pure projections. Use the same projection for account cards, account details, Activity context and reconciliation preview. Differential tests against the legacy oracle.
3. **FM-01E-03 — Complete account deletion safeguards.** Block deletion for all known dependent transaction, Lending and Pool/Recurring references; provide actionable details. Re-run the reference registry tests whenever a new module adds a relation.
4. **FM-01E-04 — Historical Cash review command and UI.** Link-only, link-and-include and intentionally-unlinked paths, including linked interest update, preview, audit and rollback.
5. **FM-01E-05 — Linked Activity and account detail events.** Add Lending principal events and preserve linked-interest classification; add recurring-linked events/lifecycle only when FM-01F canonical records are integrated.
6. **FM-01E-06 — Audit/Data Health and export parity closeout.** Reconcile all supported audit entities, review findings and export contracts. Full backup/import remains owned by FM-01J; reports by FM-01I. Maintain explicit cross-module regression coverage.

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

PR #190 successfully delivered the approved Activity summary and Accounts hierarchy integration, but it did not complete FM-01E parity. The most consequential blockers are the weaker account deletion guard, missing historical Cash review workflow, incomplete canonical balance integration, lossless optional/null field mismatch, and missing linked Lending/Recurring Activity effects. The audit is a planning and documentation artefact only; no application code or production resource was changed.


## 9. FM-01E-01 implementation checkpoint — 24 December 2026

Implementation has started on `feat/fm01e-01-lossless-contracts-reference-registry`, based on the merged PR #191 staging baseline. The current slice:
- Extends the Next workspace Account/Transaction shapes to retain nullable/missing legacy opening dates and account references, unknown account types/kinds and unknown source properties.
- Relaxes the version-1 staging envelope validator only for these documented legacy-compatible cases; it does not migrate or rewrite existing local data.
- Keeps unknown historical transaction kinds visible but excludes them from balance postings; ordinary transaction creation rejects unsupported kinds and accounts with unknown type or missing/invalid opening date.
- Preserves unknown existing transaction properties when an ordinary transaction is edited.
- Adds a pure account-reference registry covering transactions (both transfer legs), Cash adjustments, reconciliation snapshots, Lending loan and nested repayment references, Account-sourced Pool funds, recurring templates, payment commitments and historical Cash review wallet links.
- Integrates deletion protection for the currently available workspace collections (transactions, Cash adjustments, reconciliations, Lending loans/repayments and Account-sourced Pool funds).

The registry's future collection adapters (Recurring, payment commitments and historical Cash reviews) are tested as pure inputs but are not yet live workspace collections. They must be wired when their canonical modules are integrated. Account deletion remains a blocking workflow; this slice does not introduce reassignment, archival or cascade deletion.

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
