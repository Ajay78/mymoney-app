# FM-01D — My Money Next Dashboard

**Date:** 23 December 2026  
**Programme:** FM-01 — Premium frontend modernisation  
**Status:** Initial visual milestone reviewed positively; FM-01E refinement implemented; CI and dedicated Pages Preview passed; manual device review pending  
**Initial feature branch:** `fm01d/dashboard-first-visual-milestone-2026-12-23`  
**Refinement branch:** `fm01e/dashboard-refinement-2026-12-23`  
**PR target:** `staging-next`  
**Branch relationship:** The refinement branch is based on PR #135's Dashboard branch. Until PR #135 merges, the refinement PR's comparison with `staging-next` includes the Dashboard baseline plus refinements; once PR #135 merges, review the remaining delta as the incremental refinement.  
**Related decision:** DEC-028

## 1. Purpose and boundary

Deliver the first major visual milestone for My Money Next: a calm, premium, mobile-first Dashboard. This is a new frontend implementation under `frontend-next/`; it does not replace or modify the existing production dashboard.

The screen is deliberately populated with invented sample values. The app remains a static mock-only frontend:
- No API, Worker, D1, OAuth, Google Drive, production endpoint or financial account is connected.
- No localStorage, IndexedDB, cookies or other persistent financial data is read or written.
- No user financial records, actual account names or actual payment amounts are included in the fixtures.
- No legacy root application, production build, service worker, backup code or Cloudflare configuration is changed.
- The Cloudflare Pages preview URL is public; sample-only content is mandatory.

## 2. Dashboard information architecture

### Header and navigation
- Compact My Money identity and clear Dashboard location.
- Desktop sidebar groups the workspace modules without creating additional implemented routes.
- Mobile layout removes the desktop sidebar and keeps the content in a single-column reading flow.
- A visible mock-environment indicator and sample-data notice prevent the preview from being mistaken for a connected finance app.

### Time scope
- **Overall** shows lifetime/overall sample totals.
- **Monthly** shows a selected calendar month, defaulting to December 2026.
- The month selector changes the selected month and its sample summary.
- Overall and monthly summaries are separate views; balances are not recalculated from the selected month's activity.

### Summary cards
- Income.
- Expenses.
- Investment contributions (not current investment valuation).
- Surplus, defined as income minus expenses minus investment contributions.

### Current balances
A separate strip displays current sample positions for:
- Bank accounts.
- Cash Wallet.
- Investment value.
- Lending receivable.
- Total assets.

Current balances are not monthly income/expense totals. Cash Wallet and Lending Pool are not conflated; this initial dashboard does not display a Lending Pool as a household cash balance.

### Supporting panels
- Six-month illustrative income/expense comparison.
- Sample spending categories and proportions.
- Recent activity with distinct income, expense and investment labels.
- Upcoming payment reminders.
- Collapsible Financial Health panel.

## 3. Visual and interaction direction

- Restrained green-led palette, soft neutral backgrounds and fine borders.
- Clear typographic hierarchy and compact, consistent cards.
- Responsive grid: four summary cards on wide screens, two on phone; supporting panels collapse to one column on phone.
- No crowded mobile sidebar or extra bottom-tab bar in this first slice.
- Buttons for Overall/Monthly, month selection and Financial Health disclosure have working local UI state.
- Respect `prefers-reduced-motion`; do not depend on external image assets or external font downloads.

## 4. Financial display rules

- All amounts are explicitly mock fixture values, not live calculations from the user's records.
- Surplus uses the formula `income - expenses - investment contributions`.
- Investment contributions and current investment value are separate labels and separate display values.
- Current balances are shown independently from the selected period's flow totals.
- Lending receivable is shown as an asset-like receivable; it is not labelled income.
- Upcoming payments are reminders only; they do not create transactions or deduct money.
- Charts and category proportions are illustrative and must not be interpreted as historical user analytics.

## 5. Acceptance criteria

- [ ] Dashboard renders at 320px mobile width without horizontal overflow.
- [ ] Desktop and mobile layouts remain legible and uncluttered.
- [ ] Overall and Monthly controls switch the summary and accessible selected state.
- [ ] Month selector changes the monthly sample values and month label.
- [ ] Surplus matches income minus expenses minus investments for both scopes.
- [ ] Current balances remain separate from period totals.
- [ ] Investment contributions remain separate from current investment value.
- [ ] Cash Wallet is separately labelled.
- [ ] Financial Health expands/collapses with correct `aria-expanded`.
- [ ] All fixtures are invented and the UI clearly states sample-only/no account connected.
- [ ] No API/network/data persistence or production dependency is introduced.
- [ ] Typecheck, lint, component tests and production build pass.
- [ ] Latest Cloudflare Pages preview for the PR head reaches final `deploy: success`.
- [ ] User completes iPhone Safari/Home Screen and desktop visual review.

## 6. Current implementation notes

Files changed for this slice:
- `frontend-next/src/App.tsx`
- `frontend-next/src/styles.css`
- `frontend-next/src/App.test.tsx`

The first pass uses existing React and CSS only; it adds no runtime dependency. All dashboard fixtures are defined locally in the component module. The design intentionally does not wire placeholder navigation items to unimplemented modules.

## 7. Initial milestone review

The initial Dashboard preview was reviewed by the user, who said: **“I like how it looks.”** Preserve its premium green-and-neutral visual direction, clear hierarchy, separation of current balances from period activity, and restrained mobile-first composition. This feedback approves the visual direction; it is not approval to merge PR #135 or to connect production data.

## 8. FM-01E refinement scope

The refinement phase keeps the approved visual direction and improves the integrity of the mock experience:

- Make the spending breakdown derive from the same selected period as the summary cards.
- Ensure category amounts reconcile exactly to the displayed expense total for Monthly and Overall scopes.
- Derive category percentages and Financial Health savings rate from the active sample totals rather than hard-coded values.
- Derive the six-month chart from the month fixture dataset.
- Clearly identify activity, reminders and health metrics as sample/illustrative content, including the reference date for reminder examples.
- Remove inert report, notification and overflow controls that imply functionality not implemented yet.
- Keep unimplemented module navigation visibly non-interactive.
- Add keyboard focus visibility and accessible disclosure relationships for Financial Health.
- Expand component tests for period switching, reconciliation, accessibility and placeholder behaviour.

All values remain invented local fixtures. No persistence, API, Worker, D1, OAuth, Drive backup, real financial data, production files or infrastructure settings are introduced.

## 9. Next step and release gate

**Automated/preview evidence (23 December 2026):** PR #136 head `47a9a1586d03677d1994ae0004dce56006fb9ddf` passed TypeScript, ESLint, all six component tests and production build in GitHub Actions run `51296661863`. Dedicated Cloudflare Pages deployment `17c4f2a2-f8eb-4f38-8f58-cbef779291aa` reached `deploy: success` at `https://17c4f2a2.mymoney-next-staging.pages.dev` for the exact same branch and commit.

**Remaining acceptance:** The 320px layout and physical iPhone Safari/Home Screen plus desktop review remain manual checks. Do not merge PR #135 or PR #136, connect any backend, or change production unless the user separately approves that exact action. Do not merge PR #135 or the refinement PR, connect any backend, or change production unless the user separately approves that exact action.
