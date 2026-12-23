# FM-01D — My Money Next Dashboard

**Date:** 23 December 2026  
**Programme:** FM-01 — Premium frontend modernisation  
**Status:** Initial mock dashboard implementation prepared in a reviewable feature branch; automated and preview verification pending  
**Feature branch:** `fm01d/dashboard-first-visual-milestone-2026-12-23`  
**Base/PR target:** `staging-next`  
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

## 7. Next step

Run the existing frontend verification workflow, inspect the generated Pages Preview, fix any build/accessibility/responsive issues, and provide the preview for user review. Do not merge this PR or connect any backend unless the user separately approves that exact action.
