# My Money — App-wide design consistency

**Status:** In progress — app-wide redesign pass  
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
3. Investments, Lending, Budgets, Savings Goals, Payments & Recurring.
4. Activity, Accounts, Calendar, Home dashboard, More and Data Health.
5. Reports and Settings remain navigation shells until their full product functionality is implemented; apply the shared visual system when those workspaces are built.
6. Light/dark, mobile, accessibility, keyboard focus and navigation regression audit.

## First implementation slice
- Replaced pale-lime primary-action tokens with an evergreen palette to avoid low-contrast primary buttons.
- Added shared-shell styling for page headings, fields, focus states and app canvas.
- Refreshed Loans & Liabilities summary, cards, forms, buttons and notices; outstanding balance now has an evergreen hero treatment.
- Aligned Investments summary hero, holding cards, selected states, action buttons, form surfaces and focus treatment to the shared evergreen system in light and dark themes.
- Used compact rupee notation in portfolio summary and holding metrics on narrow screens, with the full exact amount available on hover; holding header and history continue to show exact values.
- Corrected screenshot-found contrast regressions: Lending Pool's light inset card now uses dark readable text and a visible action; Accounts breakdown and account balances use accessible foreground colours.
- Wealth follow-up: liability/review indicators and validation errors now use semantic theme colours in dark mode.
- Kept investment calculations, manual valuations, contribution linking, records and persistence behavior unchanged.
- Extended the shared visual system across Lending, Budgets, Savings Goals, Payments & Recurring, Calendar, Activity, Accounts, More and the dashboard shell, with dark-mode and mobile-safe-area refinements.
- Reports and Settings are currently navigation placeholders in the app; this presentation pass does not pretend to implement missing product functionality.
- Wealth consolidation from PR #251 is now part of staging-next; follow-up dark-mode warning and validation colours are handled separately in PR #254.
- No module calculations, data, routes or persistence behavior changed.

## Validation gates
- TypeScript, ESLint, unit tests and production build at exact PR head.
- Isolated Cloudflare Pages preview with synthetic test data only.
- Check Home, Activity, Accounts, Investments, Lending, Budgets, Goals, Payments & Recurring, Calendar, More and Data Health in light and dark mode on iPhone.
- Check forms, dialogs, filters, tabs, empty states, summary cards, action contrast, safe-area navigation and large currency values.
- Review Wealth from PR #251 as part of the same staging acceptance; keep both PRs unmerged until the complete experience is reviewed.
- User device acceptance and explicit merge approval are separate gates. No merge is implied.


## Investments primary-action consistency audit — 27 December 2026

The coordinated audit found the Investments workspace still defined its light-theme primary action with the superseded pale-lime colour, while the shared design system and dark-theme override use semantic primary tokens. The primary action now uses `--color-primary` and `--color-on-primary` in both themes. This is presentation-only; holding values, valuation history, contribution linking, basis corrections, account postings and persistence are unchanged. Exact-head CI, isolated Pages preview and iPhone review are required before acceptance.
