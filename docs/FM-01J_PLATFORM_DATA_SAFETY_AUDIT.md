# FM-01J — Data Health, Audit and safe data portability audit

**Date:** 27 December 2026  
**Target:** `staging-next`  
**Implementation PR:** #260 (single consolidated PR; draft/open/unmerged)  
**Production reference:** `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`  
**Legacy source:** root `index.html`  
**Safety:** synthetic/mock browser-local workspace only; no backend, Worker, D1, OAuth, Drive or production changes.

## 1. Legacy source audit

Inspected the legacy app in `index.html`:

- Data Health and Settings markup: lines 2203–2215.
- Data Health checks and review presentation: lines 3586–3657.
- Safe navigation to source records: lines 3659–3684.
- Local JSON export/import: lines 3690–3692.
- Google Drive backup/inspect/restore and API integration: lines 2235–2350.

### Legacy Data Health capabilities to preserve

| Area | Legacy check |
|---|---|
| Transactions | Positive amount, valid date, account reference and transfer destination |
| Personal Lending | Loan principal/date/due date/account; principal over-repayment; unique repayment IDs; non-negative principal/interest; repayment date and chronology; repayment account; one matching linked interest-income record; duplicate/unexpected interest links |
| One-time payments | Positive amount, due date, account reference, paid transaction existence and Expense/amount/account match; overdue reminder |
| Recurring reminders | Positive amount, next due date, frequency and account; paused reminder; overdue reminder without auto-creating a transaction |
| Duplicate suggestions | Candidate scoring, side-by-side review and explicit Keep both decision |
| Review history | Mark expected, dismiss, show again; decisions do not alter financial records |

## 2. Next implementation

The Next workspace already has a shared versioned local snapshot and audit-diff capture across Accounts, Activity, Lending, Planning, Investments, Liabilities and Assets. PR #260 extends it as follows:

- Data Health groups cover Accounts, Transactions, Personal Lending, Planning, Payments & Recurring, Investments & Wealth, and Audit History.
- Legacy payment and recurring checks/reminders are restored for Next canonical records.
- Cross-module reference findings navigate to the owning workspace; transaction and lending findings retain their more specific open-record navigation.
- Data Health review decisions and duplicate Keep both decisions create audit events.
- Local JSON export emits the current versioned Next envelope.
- Import first validates the current schema and integrity rules, then displays record counts. Replacement is a separate explicit action and is atomic with respect to localStorage: publish occurs only after the write succeeds.
- A restore audit event is appended to the restored audit history.
- A valid current-format backup can recover a malformed local browser workspace.

No finding silently fixes, deletes, relabels or deduplicates a financial record.

## 3. Import and backup boundaries

The legacy app supports local JSON export/import plus Google Drive OAuth, automatic backup, read-only Drive inspection and preview-before-restore. The current public Next preview is synthetic-only and has no approved production backend or OAuth connection.

PR #260 therefore implements **current Next schema local JSON portability only**. It does not claim legacy backup-format compatibility or Google Drive parity. Legacy-format import requires a field-by-field mapping of accounts, transactions, assets, liabilities, investments, recurring/payment records, Lending, audit and historical semantics, with omission/duplicate analysis and rollback tests. Google Drive requires independently verified staging isolation and a separate backend/OAuth approval. Neither is inferred from this frontend request.

## 4. Validation and acceptance

Required before merge:
- TypeScript typecheck.
- ESLint.
- Unit tests for cross-module findings, legacy payment reminders, review audit events, backup preview, invalid-file rejection, restore replacement and malformed-storage recovery.
- Production build.
- Exact-head deployment in the dedicated `mymoney-next-staging` Pages project.
- iPhone Safari/Home Screen review of Data Health, Settings, export, import preview, cancel and explicit restore.
- Confirm public preview contains synthetic data only.

Current state: implementation is underway. Automated checks, exact-head Pages deployment and user device acceptance are pending. PR #260 is draft/open/unmerged.

## 5. Protected boundaries

- No real financial data in public staging.
- No production `main`, Pages, Worker, D1, API, OAuth, Drive, credentials or infrastructure changes.
- No legacy localStorage key access or import.
- No automatic repair or destructive duplicate cleanup.
- No merge until exact-head CI, preview and user acceptance; explicit “Merge” remains required.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.
