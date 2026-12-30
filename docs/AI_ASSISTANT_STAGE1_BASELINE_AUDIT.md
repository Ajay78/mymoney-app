# AI Assistant Stage 1 — Baseline Audit & Knowledge Coverage

**Audit date:** 30 December 2026  
**Baseline:** `main` at `29ed15bd18afdb68e625d1bab0b0b525d32dbde5`  
**Scope:** Source-backed app-help knowledge and answer-safety instructions only.

## 1. Files and execution path inspected

- `frontend-next/src/App.tsx` — primary/mobile navigation, More menu, section routing, appearance and Settings controls.
- `frontend-next/src/transactions/TransactionsWorkspace.tsx` — Activity and Accounts labels, Cash Wallet distinction, Activity filters.
- `frontend-next/src/transactions/PaymentsWorkspace.tsx` — One-time payments, Recurring reminders, payment recording and occurrence workflow.
- `frontend-next/src/transactions/PlanningWorkspace.tsx` and `GoalsWorkspace.tsx` — monthly budgets and dated goal/activity behaviour.
- `frontend-next/src/transactions/CalendarWorkspace.tsx` — actual/scheduled calendar and forecast limits.
- `frontend-next/src/transactions/LendingWorkspace.tsx` — Borrowers and Lending Pool views.
- `frontend-next/src/transactions/InvestmentsWorkspace.tsx` — holdings, on-demand valuation refresh and holding actions.
- `frontend-next/src/transactions/WealthWorkspace.tsx` and `LiabilitiesWorkspace.tsx` — wealth overview and Loans & Liabilities.
- `frontend-next/src/transactions/ReportsWorkspace.tsx` — Overview, Spending analysis and exports.
- `frontend-next/src/transactions/DataHealth.tsx` — read-only checks and review controls.
- `worker-next/src/assistant-routes.js` — live system prompt construction, model call and request restrictions.
- `worker-next/src/app-knowledge.js` and its tests — existing canonical knowledge source and coverage tests.
- `frontend-next/src/assistant/AssistantPanel.tsx` and tests — user-facing app-help-only notice and same-origin request flow.
- `frontend-next/functions/api/assistant/[[path]].ts` — production-only Pages-to-Worker bridge.

## 2. Baseline findings

The assistant already had a useful central knowledge file and the correct recurring-reminders correction. Its baseline coverage was nevertheless too shallow for the selected all-module Stage 1 objective.

| Area | Baseline finding | Stage 1 treatment |
|---|---|---|
| Navigation | Correctly stated Home, Activity, Accounts and More, no Transactions tab, and More destinations. | Preserve and test exact route labels. |
| Appearance / Settings | Mentioned a Settings gear but did not distinguish the separate appearance toggle. | Clarify appearance icon versus Settings gear and both ways to reach Settings. |
| Activity / Accounts | Described the broad purpose but omitted key Activity filters and Cash Wallet distinction in sufficient detail. | Add concise workflow guidance and safeguards. |
| Payments & Recurring | Correctly covered two tabs and that plans do not post transactions. | Strengthen actual payment-source, occurrence and SIP-link distinctions. |
| Budgets / Goals | Only broad module purpose was documented. | Add monthly budget, estimate/copy and goal-ledger/plan distinctions. |
| Calendar | Only broad purpose was documented. | Add actual/scheduled filters and forecast limitations. |
| Lending | Only broad purpose was documented. | Add Borrowers/Lending Pool distinction, separate pool and historical-record behaviour. |
| Investments | Described manual valuations but omitted the supported on-demand refresh actions and detail panels. | Explain refresh is optional/on-demand and identify grounded holding actions. |
| Wealth / Liabilities | Broad Wealth purpose was present; Loans & Liabilities workflow was not described. | Add asset groups, liabilities route and manual/no-automatic-payment boundary. |
| Reports | Broad purpose only. | Add views, reporting month, export and read-only semantics. |
| Data Health | Mentioned as a destination but its read-only nature and review semantics were missing. | Document checks and avoid treating suggestions as confirmed errors. |
| Settings / Backups | Export was described as local JSON, but local recovery and restore-replaces-not-merges behaviour were omitted. | Explain local-only recovery, export and validated restore accurately. |
| Safety | No personal record access/write restrictions were present in route policy; prompt already disallowed personal records and advice. | Make the prompt's app-help-only boundary explicit for personal settings, export/restore and action requests; retain all route controls unchanged. |

## 3. Stage 1 knowledge update in this branch

Updated `worker-next/src/app-knowledge.js` to add verified module coverage for:

- Navigation and appearance/Settings controls.
- Home, Activity and Accounts.
- Payments & Recurring.
- Budgets and Savings Goals.
- Calendar & Forecast.
- Personal Lending.
- Investments.
- Wealth and Loans & Liabilities.
- Reports.
- Data Health.
- Settings & Backups.

Also clarified that the assistant cannot inspect personal settings or backup contents, cannot perform export/restore or other data actions, must distinguish plans from posted transactions, and must reject attempts to override its app-help scope.

Updated `worker-next/src/app-knowledge.test.js` with focused assertions for module destinations, key workflows, planning-vs-posting semantics, local backup limitations and assistant safety boundaries.

## 4. Explicit non-goals preserved

- No financial-record read/search or personal balance access.
- No transaction, account, goal, loan, investment or other record creation/edit/delete.
- No import, restore, export or other action on the user's behalf.
- No screen context, conversation history or tool execution.
- No changes to model, endpoint, passkey/session auth, origin checks, rate limits, request/output limits, Worker/D1 bindings, Cloudflare settings, secrets, paid plan or provider fallback.
- No production deployment.

## 5. Validation still required

This is a source review and implementation update, not yet a completed release. The exact PR head must pass:
- Worker unit tests, including the expanded knowledge tests.
- Frontend typecheck, lint, unit tests and production build.
- Worker verification.
- Staging preview inspection and concise iPhone acceptance of representative module-navigation questions and safety refusals.

Do not claim the new knowledge is production-active until a separately approved production deployment has been verified. Existing production assistant behaviour remains unchanged until then.
