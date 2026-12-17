# My Money — Feature Register

**Purpose:** Track agreed feature scope and evidence-based delivery status. The Product Roadmap defines direction and sequence; this register tracks core delivery; the Enhancement Backlog holds optional future improvements.

## Status definitions

- **Not started** — agreed work has not begun.
- **In progress** — implementation or validation is underway.
- **Completed** — agreed core scope is merged to `main`; acceptance criteria, scenario tests and regression checks pass; limitations and references are recorded.
- **Blocked** — a dependency, decision or defect prevents safe progress.

Backlog enhancements do not reopen or block a Completed feature unless they expose a defect, missing core requirement, financial-accuracy issue or data-safety risk.

## Active roadmap register

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| P1A | Account reconciliation | Select account and statement date; enter actual statement/physical balance; calculate app balance on that date; show difference and transparent breakdown; preserve history; never silently alter transactions. Test historical dates, transfers, lending/pool movements, empty and legacy records, and difference signs. | Completed | Merged to `main` via PR #83 (merge commit `80cbefd647db06e3cfd809197cc48bfc8fda9a51`). Staging sample dataset/safeguards merged via PR #84 (merge commit `08a39e1d4d57692eaba7c553d8c62b9ad33a8df6`). Inline JavaScript syntax and calculation scenario checks passed; user confirmed staging testing completed. Known limitations: opening balance has no effective date and is treated as baseline; undated/invalid-dated balance-affecting records are excluded from historical calculation and flagged. Optional improvements remain in Enhancement Backlog; they do not block core completion. |
| P1B | Duplicate transaction detection | Identify likely duplicates using multiple signals; show both records; allow keep/edit/explicit removal; dismiss false positives; never auto-delete. Test near-matches and legitimate repeated payments. | Completed | Merged via PR #85 (merge commit `24fa458956671d33d8855f4d339967905a9bce16`). Includes reviewable candidate pairs in existing Data Health, confidence/reason explanation, Edit A/B, confirmed Delete A/B, and persistent Keep both decisions. Exact/near-match, different-account, recurring-payment and linked-lending scenario checks passed; inline JavaScript syntax validation passed. User confirmed staging tests for duplicate detection and all five actions. No automatic deletion or merging. Optional confidence tuning and bulk review remain in Enhancement Backlog (EN-P1B-01, EN-P1B-02).
| P1C | Audit trail and safe corrections | Trace important edits/deletes and balance-affecting changes; record before/after values and timestamp, with optional reason support; audit data must not affect balances. Test linked repayments/interest records, transaction/account changes, reconciliation snapshots, legacy data and audit retention. | Completed | Merged to `main` via PR #94 (merge commit `1c389980b9dae9ef638f40c4a48daebdc3567911`). Adds an additive `auditLog` collection, read-only audit history in Data Health, 30-entry pagination through the 250-event retention window, readable changed-field summaries, a dedicated lending-repayment view grouping principal/interest with linked interest income, expandable technical snapshots, and compact CSV export of all retained events with record context and changed fields only. Inline JavaScript syntax and targeted helper/scenario checks passed. User confirmed all planned P1C checks completed successfully on production on 17 December 2026. Optional CSV presentation polish remains separate as EN-P1C-02 and does not block core completion.
| P1D | Phase 1 exit review | Validate P1A–P1C together; pass financial calculation and regression scenarios; resolve critical/high defects; update documentation. | Completed | Phase 1 exit review completed 17 December 2026. Automated checks: both inline scripts compiled with `new Function`; synthetic account balance and historical balance scenario (₹1,195 expected/actual) passed with income, expense, transfers, lending principal/repayment and Lending Pool funding; duplicate detection edge cases passed (same-account match, different-account exclusion, four-day exclusion, linked-lending exclusion, Keep Both suppression); audit retention capped at 250 events. User completed the combined iPhone staging regression using isolated sample data and confirmed all checklist items passed: reconciliation/history without transaction or balance mutation, duplicate review controls, audit history/CSV, lending and pool balances, dashboard/net-worth consistency, module loading, persistence and mobile usability. No unresolved critical/high defects identified in this review; no open PRs at review time. GitHub Pages deployment after PR #96 was verified successful (workflow run `50040129054`). Optional enhancements remain tracked separately and do not block Phase 1. |
| P2 | Proper Cash Wallet | Real cash balance/ledger; bank-cash transfers; income/expense/lending flows; dated opening balance; physical reconciliation; safe review of historical Cash labels; no double counting with Lending Pool. | Completed | Core Cash Wallet scope merged via PR #98 (merge commit `8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`): wallet-linked income/expenses/lending, bank-cash transfers, dated opening balances, auditable physical-cash adjustments and individual historical Cash review. EN-P2-01 merged via PR #99 (merge commit `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`): compact **Link only** / **Link and include** choices, Link only default, balance preview and audit recording, including linked lending interest. Automated calculation/scenario checks and the complete combined staging/iPhone regression passed. On 17 December 2026, user confirmed all recent changes are working on production, completing the post-merge verification gate. No unresolved critical/high issues were reported in this review. Optional future improvements remain separate from the agreed core scope. |

## Existing baseline references

Do not backfill Completed status solely because a feature appears in the app or a historical PR exists. Verify current implementation, agreed scope, merged PR and acceptance/regression evidence first.

| Reference | Area | Evidence/status note |
|---|---|---|
| BASE-REC-01 | Recurring duration and Calendar occurrence lifecycle | PR #80 was reported merged on 17 December 2026. Treat as existing baseline; verify current `main` and acceptance behaviour before extending. Does not imply Phase 1 completion. |
| DOC-GOV-01 | Roadmap governance documentation | Proposed by this PR. Adopted through the project governance documentation PR; see the Decision Log for the governance baseline. |

## PR and change traceability

Every implementation PR must identify its Feature ID and, where relevant, Enhancement ID and Decision Log entry. It must record scope, changed files/systems, acceptance scenarios, syntax/calculation tests, mobile testing status, data-safety impact, limitations and documentation updates. Use `.github/PULL_REQUEST_TEMPLATE.md`.

Feature status is authoritative here. Roadmap wording about current status and immediate next steps must agree with this register. Open PRs do not change a feature's status to Completed. Older open PRs must be reviewed for relevance and conflicts before reuse; they are not automatically active roadmap work.

## Update protocol

For each status update record date, exact scope/criteria passed, PR and merge commit (only after verified merge), tests performed/not performed, known limitations/backlog IDs, and next roadmap task. Keep this register concise; do not turn every backlog idea into a mandatory acceptance criterion.
