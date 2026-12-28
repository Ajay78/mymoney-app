# My Money — Shared Design-System Foundation

**Status:** Design specification and audit; no runtime implementation included  
**Date:** 24 December 2026  
**Decision context:** DEC-058  
**Target:** My Money Next, isolated staging  
**Depends on:** PR #176 (product modernisation direction), PR #177 (competitive UX research and Dashboard blueprint)

## 1. Purpose and boundary

This document turns DEC-058's shared-system requirement into a concrete, reusable design specification. It is the foundation for the Dashboard's first major visual milestone and later module redesigns. It is not a page redesign, component implementation approval, financial-rule decision, navigation change, data migration or production release approval.

The system must make My Money feel like one coherent, premium product while preserving the meaning and safeguards of every financial action. It should be mobile-first for iPhone Safari and the Home Screen shortcut, responsive on desktop, accessible, calm and information-dense only where useful.

## 2. Current implementation audit

The current staging source already contains a starter design-system area under `frontend-next/src/design-system/`:

| Existing asset | Current role | Audit finding / next treatment |
|---|---|---|
| `tokens.css` | Light/dark semantic colours, typography families, spacing, radii, shadows, control heights and motion | Good starting vocabulary; needs documented token contract, type scale, layout/safe-area tokens, semantic chart roles and usage rules. |
| `components.tsx` | Button, Card, Badge, NavItem, TextField, EmptyState, LoadingState, ErrorState and Dialog | Useful primitives; expand only when real product workflows need them. Define variants, states, accessibility and mobile behaviour. |
| `components.css` | Styling for current primitives | Existing focus, reduced-motion and small-screen rules are a base; review consistency, touch sizing, dialog scroll/focus lifecycle and contrast. |
| `DesignSystemPreview.tsx` / `preview.css` | Visual component/theme preview | Keep as the system's review surface; make it a real acceptance gallery rather than a decorative sample page. |
| `components.test.tsx` | Component tests | Extend to cover interaction, accessibility semantics and responsive/state contracts. |

The current Dashboard in `App.tsx` is a synthetic-data prototype with page-specific composition and styles. It should consume the shared system rather than grow a second, unrelated visual language. Before any code changes, inspect all imports/usages and CSS cascade so existing transaction and Lending workflows are not inadvertently restyled or broken.

### Known gap between starter primitives and product needs

The existing starter is not yet a complete product design system. It does not by itself establish approved contracts for metric/financial-position displays, transaction rows, filters/search, segmented period controls, collapsible sections, chart presentation, progress indicators, inline alerts/toasts, confirmation flows, table/list density, skeletons, partial/stale data or responsive page shells. These are proposed system capabilities, not claims that current app functionality is missing.

## 3. System principles

1. **Semantic before decorative:** components consume semantic roles, not hard-coded page colours.
2. **One source of visual truth:** avoid parallel global styles and one-off component variants.
3. **Composable, not monolithic:** primitives form domain-aware patterns; pages compose patterns.
4. **Progressive disclosure:** show the important summary first; reveal details on demand without hiding warnings.
5. **Financial clarity:** distinguish actual, projected, estimated, pending, stale and unavailable values in both text and visual treatment.
6. **Safe by design:** destructive/financially consequential actions retain explicit review and confirmation; visual simplification never weakens guards.
7. **Mobile-first:** no horizontal overflow; thumb-friendly actions; respect safe areas and dynamic viewport sizing.
8. **Accessible by default:** keyboard and screen-reader semantics, visible focus, contrast, reduced motion and non-colour status cues.
9. **Restraint:** limited accent palette, purposeful charts, subtle elevation, no decorative gradients/glass effects or crowded KPI grids.
10. **Consistent, not rigid:** shared patterns allow deliberate density/layout variants where the workflow justifies them.

## 4. Token contract

Keep existing CSS custom properties as the base and evolve them with documented semantic groups:

- **Colour:** canvas, surface levels, text primary/secondary/tertiary, border/default/strong, brand/accent, positive, warning, danger, information, and chart series. Each role needs light and dark values and contrast checks.
- **Typography:** display, page title, section title, body, label, helper, caption and numeric styles. Currency/quantity values use tabular numerals; do not shrink important INR values until illegible.
- **Spacing:** retain a consistent 4px base scale; define page gutters, section rhythm, card padding and compact/comfortable density.
- **Shape/elevation:** small/medium/large radii, card and overlay elevation; avoid shadow stacking.
- **Layout:** content max-width, mobile gutters, responsive breakpoints, sidebar width, bottom-navigation height and safe-area insets.
- **Controls:** minimum heights and hit areas for touch, input typography, focus ring and disabled/read-only treatments.
- **Motion:** fast/normal durations and easing; honour `prefers-reduced-motion`.
- **Charts:** semantic series roles and grid/axis/text roles; include text summaries and drill-down, never colour-only meaning.

Do not add tokens solely for a single screen. New tokens require a usage, theme mapping and preview/test.

## 5. Component and pattern catalogue

### Core primitives
- Button: primary, secondary, quiet/ghost, destructive; sizes; loading/disabled; icon-only requires accessible name.
- Card/surface: standard, raised and subtle; header/body/footer slots; avoid nesting cards without information-architecture reason.
- Badge/status: neutral, positive, warning, danger, information; pair with text or icon.
- Text field: label, hint, validation, prefix/suffix, numeric input and read-only states.
- Select/search/filter controls: labelled, keyboard-operable, clearable where relevant, mobile-friendly.
- Dialog/sheet: desktop dialog and mobile sheet adaptation, explicit close/cancel, scroll containment and focus return.
- Inline alert/toast: severity, reason and next action; transient toast must not be the only record of a financial warning.
- Empty/loading/error/partial/stale/unavailable states.

### Financial patterns
- Metric row/card with label, value, period, source/freshness and optional comparison.
- Financial-position breakdown that separates cash, accounts, investments, receivables and liabilities without double-counting.
- Money-flow summary and chart with accessible text equivalent, meaningful scale and source drill-down.
- Transaction row/timeline with date, type, account/payment mode and signed amount.
- Progress indicator for budgets/goals with value, target, period and text alternative.
- Attention item with severity, reason, due context and direct route to the underlying record.
- Collapsible section with accessible name, state and persistence rules where appropriate.
- Period selector/segmented control with clear selected state.
- Confirmation/review panel that presents the exact financial effect before save.

Do not implement every catalogue item in one batch. Prioritise the subset required by the Dashboard and build the rest as modules need them.

## 6. Layout and navigation contract

- Preserve primary navigation Home / Activity / Accounts / More, with More last. No new bottom tab is proposed.
- Use a shared page shell with predictable header, content width, scroll region and responsive navigation.
- iPhone uses a single-column content flow and existing bottom navigation; reserve safe-area space and ensure the last control can scroll above the navigation.
- Tablet/desktop may use a restrained two-column content grid after the page's primary hero/summary.
- Contextual module navigation must not obscure the four primary destinations or create a second competing navigation hierarchy.
- Popovers and dialogs must fit the actual viewport, scroll internally when needed and never trap essential actions below the fold.

## 7. Accessibility and responsive acceptance

For every shared component and pattern, document and test:
- semantic HTML and accessible name/description;
- keyboard operation, visible focus and logical focus order;
- contrast in light/dark themes and status cues not relying on colour alone;
- touch target and spacing at narrow iPhone widths;
- zoom/text scaling and no horizontal overflow;
- reduced-motion behaviour;
- dialog/sheet focus entry, Escape/cancel, close and focus restoration;
- long INR values, negative/zero values, long labels and empty/error states.

Use WCAG 2.2 AA as the target benchmark, while recording any known exception rather than claiming compliance without evidence.

## 8. Design-system preview and test strategy

The preview gallery should demonstrate:
- light and dark semantic tokens;
- typography and currency numerals;
- all button/card/badge/form states;
- dialogs/sheets at desktop and mobile widths;
- alerts, confirmation, empty/loading/error/partial/stale states;
- financial metric, transaction row, progress and attention patterns;
- keyboard/focus and reduced-motion behaviour.

Tests should verify observable semantics and interactions, not implementation details alone. Add visual review scenarios for 320–390px mobile widths, tablet and desktop; long amounts and content; safe-area/bottom-nav overlap; theme contrast; and keyboard navigation. Exact-head typecheck, lint, unit tests and production build remain required for later code PRs.

## 9. Dashboard design handoff

The Dashboard blueprint remains the product's first major visual milestone. It should use this system for the financial-position hero, monthly money flow, attention centre, goals/budget progress, recent activity, period selector and quick-add entry point. Use synthetic data only and label sample values clearly. Every financial number must have a supported source/formula or remain explicitly illustrative; no placeholder total may masquerade as a real calculated net worth.

Before Dashboard implementation, deliver:
1. token and component mapping from this spec;
2. mobile-first low-fidelity wireframe;
3. high-fidelity responsive prototype and representative empty/partial/warning states;
4. traceability map for each displayed number and interaction;
5. parity and regression matrix for the workflows affected;
6. separate scoped staging implementation proposal and user approval.

## 10. Delivery stages and status

| Stage | Deliverable | Status |
|---|---|---|
| A | Audit starter tokens/components and define shared system contract | This document |
| B | Review/approve visual direction and component priorities | Pending |
| C | Implement system refinements on isolated staging branch with tests and preview | In progress — approved and tracked in PR #179; exact-head checks and user preview review pending |
| D | Produce Dashboard wireframe and high-fidelity prototype using approved system | Next after PR #179 review/acceptance |
| E | Submit separate Dashboard runtime implementation proposal | Not started; separate approval required |

This document does not authorise Stage C runtime code, page redesign, new navigation, financial-rule changes, schema/data changes, production deployment or infrastructure changes.

## 11. Explicit exclusions

- No changes to financial calculations, validation rules, linked-record effects or data contracts.
- No changes to primary navigation or addition of tabs.
- No production `main`, real financial data, Worker, D1, OAuth, Google Drive backup, Cloudflare settings or deployment changes.
- No attempt to resolve or fold in PR #175's outstanding Lending issues/parity; those remain held as recorded in PR #175.
- No claim that the current design system or any module is complete.
