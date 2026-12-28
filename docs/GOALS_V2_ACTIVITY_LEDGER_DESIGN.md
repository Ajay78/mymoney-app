# Goals v2 — Activity Ledger and Planning Calculations

**Status:** Approved for implementation on the staging-only FM-01F branch  
**Active module:** Goals v2 only  
**Next planned enhancement:** Budgets v2, after Goals v2 staging acceptance  
**Data:** Synthetic browser-local staging workspace only  
**Principle:** Preserve the intelligence. Reinvent the experience.

## 1. User-approved scope

Goals v2 supports both:
- Manual goal activity: contributions, withdrawals and balance adjustments.
- Optional links to existing Activity transactions.

A goal entry is a tracking record, not a bank posting. Creating, editing, deleting or linking a goal entry must not create a transaction, transfer money, or change any account/Cash balance. Linking references an already-recorded transaction and must never duplicate it.

## 2. Goal activity model

Each goal has an opening balance and a dated activity ledger.

- Existing goals: carry the current saved amount forward as the opening balance as of the day ledger tracking begins. Set the ledger-start date to that day, label the amount as a carried-forward legacy balance, and do not backfill or link older transactions that may already be included in the saved total. New entries and transaction links must be dated on/after the ledger-start date. Do not invent historical contribution dates.
- New goals: the initial saved amount is the opening balance.
- Activity types: Contribution (+), Withdrawal (-), Adjustment increase (+), Adjustment decrease (-).
- Amounts are positive inputs with direction expressed by activity type; calculations use safe integer paise.
- Every activity has a date and optional note.
- A linked activity references one existing Activity transaction. The user explicitly chooses whether it counts as a contribution or withdrawal. Linking does not post or edit that transaction.
- One transaction may be linked to at most one goal activity in this release. A linked activity uses the transaction's full amount and date. Partial allocation of one transaction across goals is deferred; users can record a partial amount manually.
- If a linked transaction is edited, its linked activity amount/date follow the transaction. Deleting a linked transaction is blocked until the user unlinks or removes the goal activity. Unlinking preserves the last recorded amount/date as a manual entry.
- Deleting a goal removes its goal activity records after confirmation; it never deletes linked Activity transactions.

## 3. Balance and history rules

Current saved balance = opening balance + contributions + adjustment increases - withdrawals - adjustment decreases.

- Never cap the actual saved balance at the target.
- Progress percentage is capped at 100%; remaining target is floored at zero.
- A withdrawal or decrease adjustment cannot make the dated running goal balance negative.
- Entries are ordered by date, with opening balance first on the ledger-start date.
- Editing/deleting a past entry recomputes the balance and all planning insights.
- Existing `saved` remains a compatibility projection of the ledger balance; it is not an independent second source of truth once ledger tracking is active.

## 4. Monthly-plan calculations

The monthly contribution plan is a dated schedule anchored to the existing plan baseline date. Each future occurrence is calculated from the original anchor using month-end clamping; do not repeatedly advance a clamped date and drift the schedule.

For an as-of date:
- Expected saved = plan baseline saved + monthly plan × number of scheduled contribution dates on or before the as-of date.
- Actual saved = opening balance + all dated ledger effects on or before the as-of date.
- Ahead/behind = actual saved - expected saved.
- An in-between contribution changes actual saved immediately; it does not reset the monthly plan baseline or count as an extra planned instalment.
- Only changing the monthly plan resets the baseline to the current date and current saved balance. Changing name, target amount, target date, or recording activity does not reset it.
- Required monthly amount is calculated using the count of remaining scheduled contribution dates strictly after today and on/before the target date. If no scheduled date remains before the deadline, explain that a one-off amount is needed rather than inventing a monthly instalment.
- Projected completion uses current actual saved plus future scheduled contributions on their actual due dates. If already complete, completion is today. If no positive monthly plan exists, no projected date is shown.
- Past target dates remain valid and are labelled; do not reject the record.

## 5. UX

Goal detail should clearly separate:
- Target amount and current saved balance.
- Progress, remaining amount and target date.
- Monthly plan, expected balance, ahead/behind variance, next contribution date and projected completion.
- Activity history with opening balance, contribution, withdrawal and adjustment entries.
- Actions: Add contribution, Record withdrawal, Adjust balance, Link existing transaction, Edit goal details, and Delete goal.

The goal edit form changes goal metadata (name, target, target date and monthly plan). Saved balance changes only through a ledger activity/adjustment so every change has a dated explanation.

## 6. Compatibility and migration

- Add a new optional `goalEntries` collection to the schema-v1 workspace snapshot. Older snapshots without it normalize to an empty array in memory.
- Preserve all existing goal fields and unknown properties.
- Do not bump the workspace schema version, clear storage, rewrite unrelated records or connect backend services.
- Existing saved amounts become opening balances only when ledger tracking is initialized, using the current date as the start boundary; older Activity transactions are excluded from linking to prevent double counting. No fabricated historical activity.
- Keep the current legacy plan baseline fields and reset semantics.
- Linked transaction references are validated and audited. Do not change DEC-050, DEC-054, account-balance calculations, Cash Wallet or Lending rules.

## 7. Required automated scenarios

1. Legacy goal with no ledger retains exactly its current saved balance and projections.
2. First ledger entry carries forward the existing saved amount exactly once.
3. Contributions between monthly dates increase actual balance immediately without changing expected plan balance or baseline.
4. Monthly expected balance increments only on scheduled dates, including month-end/leap-year clamping.
5. Withdrawals and decrease adjustments reduce balance; overdrawn dated sequences are rejected.
6. Editing/deleting an old entry recomputes balance, variance and projections.
7. Target changes do not change saved balance or ledger history.
8. Monthly plan changes reset baseline to current date/current balance; other edits do not.
9. Required contribution calculation counts only actual remaining scheduled dates before the deadline.
10. Completion forecast lands on the due date that reaches target, not a simple month-count approximation.
11. Linked transaction amount/date stay synchronized; one transaction cannot be linked twice.
12. Deleting a linked transaction is blocked until unlink; unlink preserves the goal activity as manual.
13. Linking a transaction never creates another transaction or changes account balances.
14. Goal deletion removes goal activity but preserves Activity transactions.
15. Paise precision, zero balances, over-target balances, past dates, empty goals and completed goals.

## 8. Delivery gates

Audit current legacy and Next behaviour; implement Goals v2 only; run complete automated regression and CI; deploy the exact branch head to isolated Cloudflare Pages; obtain the user's iPhone acceptance; then reconcile Feature Register, Backlog, Roadmap, Decision Log and PR summary before requesting explicit merge approval. No production changes.
