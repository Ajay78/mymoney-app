# My Money — App-wide design consistency

**Status:** In progress  
**Branch:** `feat/app-wide-design-consistency`  
**Target:** `staging-next` only  
**Scope:** Presentation only; no financial calculations, persistence schema, posting, backup, Worker, D1, OAuth, Drive or production changes.

## Design direction
Use consolidated Wealth as the visual reference: confident evergreen surfaces, restrained emerald accents, clean typography, rounded cards, clear hierarchy and high-contrast actions. The app should feel like one product without forcing every module into an identical layout.

## Shared foundations
- Evergreen primary actions with white text in light mode and accessible mint/evergreen treatment in dark mode.
- Consistent canvas, surface, border, muted-text, status and chart tokens.
- Shared page-heading hierarchy, spacing, card radii, focus rings and control heights.
- Semantic status colours remain distinct: positive, warning, danger and information.
- Module-specific information architecture remains intact.

## Delivery sequence
1. Shared palette and component foundations.
2. Loans & Liabilities as the first full module alignment after Wealth.
3. Investments (visual alignment now implemented in this PR), followed by Lending, Budgets, Goals, Payments & Recurring.
4. Activity, Accounts, Calendar, Analytics, Settings and remaining workspaces.
5. Light/dark, mobile, accessibility and navigation regression audit.

## First implementation slice
- Replaced pale-lime primary-action tokens with an evergreen palette to avoid low-contrast primary buttons.
- Added shared-shell styling for page headings, fields, focus states and app canvas.
- Refreshed Loans & Liabilities summary, cards, forms, buttons and notices; outstanding balance now has an evergreen hero treatment.
- Aligned Investments summary hero, holding cards, selected states, action buttons, form surfaces and focus treatment to the shared evergreen system in light and dark themes.
- Used compact rupee notation in portfolio summary and holding metrics on narrow screens, with the full exact amount available on hover; holding header and history continue to show exact values.
- Kept investment calculations, manual valuations, contribution linking, records and persistence behavior unchanged.
- No module calculations, data, routes or persistence behavior changed.

## Validation gates
- TypeScript, ESLint, unit tests and production build at exact PR head.
- Isolated Cloudflare Pages preview with synthetic test data only.
- Check Loans & Liabilities and Investments in light and dark mode on iPhone, including add/edit forms, valuation and holding actions, and action contrast.
- Expand the same shared primitives to remaining modules in subsequent reviewable slices.
- User device acceptance and explicit merge approval are separate gates. No merge is implied.
