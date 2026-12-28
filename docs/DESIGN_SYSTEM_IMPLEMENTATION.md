# Shared Design-System Implementation — Staging Delivery

**Status:** Implemented on feature branch; awaiting exact-head CI, preview and review
**Decision:** DEC-058; implementation approved by user on 24 December 2026
**Foundation specification:** `DESIGN_SYSTEM_FOUNDATION.md`
**Target:** `staging-next` only

## 1. Scope delivered

This slice evolves the existing `frontend-next/src/design-system/` starter. It does not replace the design system, restyle production screens, or integrate the new patterns into financial workflows.

### Token foundation
- Adds a documented type scale for captions, labels, body, section and page headings.
- Adds semantic chart series/grid roles in both light and dark themes.
- Adds page gutter, content width and safe-area inset tokens.
- Raises shared medium control height to 44px and small controls to 36px for more reliable touch use.
- Improves light-theme text/border contrast while retaining the established green identity.
- Preserves reduced-motion token behaviour.

### Reusable financial patterns
New presentational components:
- `FinancialMetric`: clear label/value/context/status hierarchy; values use tabular numerals and wrap safely.
- `InlineAlert`: semantic status/alert roles; warning and danger are assertive, information/success are polite.
- `ProgressBar`: bounded numeric range, accessible formatted value text, and semantic primary/positive/warning/danger tones so over-budget states can be communicated without changing financial calculations.
- `CollapsibleSection`: button-based disclosure with `aria-expanded` and `aria-controls`.
- `TransactionRow`: responsive label/detail/date/amount layout with explicit amount tone.

These components are display-only. They do not calculate balances, mutate records, navigate, or save data.

## 2. Preview and access

The existing showcase remains available through the existing query entry point:
`?showcase=design-system`

The preview now demonstrates:
- light/dark tokens and status badges;
- action and form states;
- empty/loading/error plus inline warning/success feedback;
- financial metrics, progress, activity rows and progressive disclosure;
- a confirmation dialog explicitly labelled as a non-financial preview.

All values in the gallery are illustrative and no account is connected. The normal app entry point and navigation are unchanged.

## 3. Tests and acceptance

Added focused tests for metric labelling/status, alert semantics, progress bounds and accessible value, collapsible disclosure interaction and transaction row amount/date semantics. Existing primitive tests remain.

Required exact-head checks:
- TypeScript typecheck;
- ESLint;
- Vitest suite;
- production Vite build;
- Cloudflare Pages staging preview for the exact reviewed commit.

Device acceptance remains a separate user review: iPhone Safari and Home Screen shortcut, narrow 320–390px widths, light/dark themes, zoom/text scaling, safe-area and bottom-navigation overlap, keyboard focus, and long INR amounts. A successful build is not proof of device acceptance or WCAG conformance.

## 4. Explicit non-scope

- No integration into Dashboard, Activity, Accounts, Lending, or other runtime screens.
- No changes to financial calculations, validations, DEC-050 save flow, DEC-057 projection, linked records, account balances or persistence.
- No navigation/tab changes or route changes.
- No schema, data migration, real financial data or localStorage migration.
- No Worker, D1, OAuth, Google Drive backup, Cloudflare configuration or service-worker changes.
- No production `main`, GitHub Pages production site or production deployment.
- No PR #175 Lending defect triage or parity changes.

## 5. Next milestone

After exact-head checks and the staging preview are reviewed, the next deliverable is a Dashboard low-fidelity wireframe followed by a high-fidelity responsive prototype using these patterns. The Dashboard must continue to use synthetic values, clearly label illustrative data, and trace every financial metric to an approved source/formula. Dashboard runtime integration remains a separate scope and approval gate.


### Cross-module visual coherence pass — 24 December 2026

The user reviewed the actual iPhone Accounts route and identified that Activity/Accounts did not feel visually consistent with Home. The current Home visual reference is the workspace-backed Dashboard in `frontend-next/src/dashboard/DashboardPrototype.tsx` and `DashboardPrototype.css`: warm off-white canvas, deep navy ink/surfaces, restrained lime accent, compact white panels, understated borders, Manrope/DM Sans typography, and SVG line icons in bottom navigation.

PR #190 now applies that visual language to the Activity/Accounts workspace: navy account-balance hero with lime emphasis, white compact cards, consistent radii/borders/shadows, aligned page heading scale and button/input treatments. The shared app shell's mobile navigation now uses the same SVG line-icon treatment as Home; header branding and mobile active-state styling are aligned to the Dashboard palette. The original account hierarchy and Activity summary placement remain unchanged. This is a presentation-only pass; financial calculations, source records, persistence and safeguards are untouched.

This is an initial consistency slice, not completion of product-wide design-system adoption. Every subsequent module must use the same shared semantic tokens and reusable patterns rather than inventing a local palette. Review actual iPhone Safari/Home Screen rendering after deployment; automated checks alone do not prove visual acceptance.


### Shared application shell correction — 24 December 2026

A code audit after user feedback found the root cause of the inconsistent navigation/header: `DashboardPrototype` rendered its own `dp-header` and `dp-mobile-tabs`, while Activity/Accounts rendered inside the separate `App.tsx` shell (`topbar` + `mobile-tabs`). The Dashboard route also returned early from `App.tsx`, bypassing that shared shell entirely. The Activity/Accounts shell conditionally inserted a contextual fifth mobile tab, whereas Dashboard always showed four. This duplicated shell ownership made the header and navigation visibly change by route.

PR #190 now routes Home through the same `App.tsx` shell as every other module, removes the Dashboard's duplicate header and mobile navigation, and standardises the mobile primary navigation to four stable destinations: Home, Activity, Accounts, More. Dashboard content retains its own information architecture and styling inside the shared shell. This establishes one source of truth for brand header, date/action area, desktop sidebar and mobile bottom navigation. Verify responsive sizing and fixed-nav safe-area clearance on iPhone after deployment.


### Primary action colour consistency — 24 December 2026

User identified that Home's Dashboard “Add a record” primary button differed in colour from Activity/Accounts. Root cause: design-system `--color-primary` remained legacy green while the Activity/Accounts stylesheet locally overrode `.ds-button--primary` to the Home lime accent. PR #190 updates the shared light/dark primary tokens to lime `#C7F36B`, navy `#172B36` on-primary text, and hover `#B8E75A`; Activity/Accounts local styling now agrees with the global token. Future modules must use shared `Button` variants and semantic tokens rather than route-specific primary colour overrides. Verify all primary actions in the deployed app, including dark theme.


### Primary action token ownership — 24 December 2026

The Activity/Accounts stylesheet no longer overrides `.ds-button--primary` or its hover state. Primary action colour is owned by the shared semantic `--color-primary`, `--color-on-primary` and `--color-primary-hover` tokens. Module styles may shape layout and component surfaces, but must not redefine primary button colours locally. The App-level test also asserts that the obsolete Dashboard-local preview tag is absent now that Home uses the shared application shell.
