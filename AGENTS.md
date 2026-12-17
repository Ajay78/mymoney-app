# Development instructions for My Money

Before planning or implementing product work, read **[docs/PRODUCT_ROADMAP.md](docs/PRODUCT_ROADMAP.md)**. It is the project's durable product direction, priority order, financial calculation contract and release policy.

## Mandatory rules

- Follow the roadmap's phase order. The immediate priority is Phase 1: financial accuracy and integrity. Do not jump to unrelated features or add feature scope without the user's explicit reprioritisation.
- Inspect current `main`, relevant code and open PRs before changing anything. Never assume an earlier chat summary describes the current code exactly.
- Prefer focused PRs with one coherent purpose. Avoid unnecessary tabs, duplicate workflows and unrelated refactors.
- Preserve all existing financial data. Never clear localStorage/Safari website data, reset the app, silently migrate/delete/deduplicate records, or restore/overwrite a backup without explicit informed approval.
- Never change Google Drive backup, OAuth, Worker, D1 or service-worker behaviour for unrelated feature work. The user has explicitly asked not to continue backup enhancements unless they ask.
- Keep financial concepts separate: transfers are not income/expenses; loan principal is not interest; lending principal is not income; investment contributions are not returns; future reminders are not transactions.
- Never infer actual bank/lender balances or actual loan principal/interest splits from estimates. Label projections clearly and let actual statement values take precedence.
- Ensure a financial event affects each relevant balance and report exactly once. Linked records must remain consistent after edit/delete.
- Keep iPhone Safari and Home Screen shortcut usability as a release requirement. Test responsive layout, modal scrolling, forms, navigation and text fit.
- Validate every inline JavaScript block for syntax before proposing a merge. Add scenario-based tests for calculations and edge cases.
- State what changed, what was tested, and what was not verified. Do not claim deployment unless confirmed.
- Create PRs for review. **Never merge without explicit user approval for that specific PR.**
- If a request conflicts with the roadmap or could cause data/balance ambiguity, explain the issue and ask before proceeding.

## Continuity

Update `docs/PRODUCT_ROADMAP.md` when a phase is completed, priorities are explicitly changed, or an important product decision is made. Do not rewrite the roadmap casually. Keep its completed/in-progress status accurate and retain the user's agreed direction.
