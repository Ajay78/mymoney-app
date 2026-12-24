# My Money — Shared shell, appearance, navigation and module customisation

**Date:** 24 December 2026  
**Status:** Cross-cutting UX correction in progress on `feat/shared-shell-theme-customise-consistency`, stacked on PR #195.  
**User feedback:** Lending forms do not match the standard design; pages opened from More do not appear correctly in navigation; dark mode does not cover all modules; Dashboard Customise omits modules.

## 1. Scope and intent

These are shared product-shell and design-system concerns. Fix them at the common architecture level rather than adding one-off patches to Personal Lending. All changes are staging-only and must preserve financial behaviour.

## 2. Standard form and dialog system

Personal Lending loan, repayment, Pool funding, opening-balance, adjustment and reconciliation forms now use the shared `Dialog`, `Button` and `ds-input` patterns from `design-system/components`. The old Lending-only backdrop/dialog shell and bespoke submit buttons are removed from the rendered flow. Forms use consistent spacing, labels, field sizing, focus treatment, error surfaces and responsive dialog sizing.

No form field, validation, date rule, calculation, save command, record shape or Pool safeguard is intentionally changed. Other modules must migrate to the same shared patterns as their existing forms are modernised; do not create a second dialog system.

## 3. Navigation and browser history

- Navigation from More and Dashboard module shortcuts updates the URL's `section` query parameter with `history.pushState`.
- Browser Back/Forward restores the section from `popstate`.
- The breadcrumb identifies the selected module.
- Home, Activity, Accounts and More remain permanent navigation items. When a More module is open, one contextual fifth item displays that module. Opening another More module replaces that fifth item rather than adding another tab. More remains directly accessible, and every More module page also exposes a visible Back to More action.
- Direct links with a valid `?section=` value continue to open the requested module.
- The four primary tabs remain Home, Activity, Accounts and More.

## 4. Global appearance

- Appearance state is owned by the shared App shell, not by Dashboard alone.
- The selected light/dark preference is stored under the UI-only local key `mymoney-appearance`; it does not enter financial workspace data or backups.
- The App shell exposes `data-theme` to every route; Dashboard receives the same state and setter.
- Shared design tokens are inherited by Activity, Accounts, Lending and secondary module surfaces. Additional explicit dark palette overrides cover hard-coded shell, Lending and Audit History surfaces.
- Dashboard dark styles cover its cards, customisation panel, module launcher, history, categories and quick-capture sheet.

The visual audit must include Dashboard, Activity, Accounts, Personal Lending, More, module placeholders and open dialogs. Theme selection is a presentation preference only.

## 5. Dashboard customisation and module access

- The existing five Dashboard content sections remain independently customisable.
- Customise controls Dashboard content widgets only; it does not list or manage the app's More modules.
- The seven independently configurable widgets are Financial position, Monthly money flow, On your radar, Goals & progress, Recent activity, Past six months and Spending categories.
- The six-month trend and category breakdown have independent visibility controls rather than being implicitly tied to Monthly money flow.
- Visibility preferences are stored locally under `mymoney-dashboard-layout-v1`, separate from financial records. Reset layout restores all seven Dashboard widgets.

## 6. Data and financial invariants

No transaction, account, loan, repayment, interest, Pool fund, adjustment, reconciliation, balance projection, source record or financial rule is modified by this cross-cutting UI slice. UI preference keys are isolated from canonical finance data. No Worker, D1, OAuth, Google Drive, Cloudflare configuration or production data is touched.

## 7. Earlier PR audit

This branch is based on PR #195, which is stacked on PR #194 and inherits PR #192's lossless contracts. Before implementation, the following were reviewed:

- PR #174 — pure Lending / Pool projection.
- PR #175 — Personal Lending / Pool workspace and its outstanding parity gaps.
- PR #187 and #188 — Dashboard integration and six-month analytics.
- PR #190 and #191 — shared shell, Activity / Accounts hierarchy and parity documentation.
- PR #192 — lossless workspace contracts and reference registry.
- PR #193 — synthetic test workspace fixtures (not a complete acceptance suite).
- PR #194 — unified account balance integration (draft dependency).
- PR #195 — Personal Lending UX modernisation and Pool empty states.

Existing PR #175 parity gaps remain open; this PR does not mark FM-01G complete.

## 8. Acceptance gates

1. Exact-head TypeScript build, ESLint, all Vitest suites and production Vite build pass.
2. Pages deployment to isolated `mymoney-next-staging` is built from the exact reviewed head.
3. Browser checks verify all module routes, contextual fourth navigation slot, visible Back to More action, breadcrumb, direct-link and Back/Forward behaviour.
4. Verify light/dark palette on all routes, dialogs, forms, cards, filters, empty states and mobile navigation.
5. Verify New loan, Add funds, repayment, opening balance, adjustment and reconciliation dialogs use shared components and retain their existing validation and data behaviour.
6. Verify all seven Dashboard widgets appear in Customise; Past six months and Spending categories can be hidden independently; preferences survive reload and Reset restores defaults.
7. Verify 320–430px iPhone, tablet and desktop layouts, focus states, keyboard use, reduced motion and safe-area clearance.
8. Confirm no canonical financial records are changed by preference updates, theme switching, route navigation or opening/closing forms.
9. User reviews exact staging preview. Merge requires separate explicit approval.

## 9. Implementation record

- Branch: `feat/shared-shell-theme-customise-consistency`
- Base: PR #195 head `b10113a107fecc5100ac6ee44367dedfe2d866be`
- Final code/documentation head: `3042f79f020cd6a839eaada2822b7a2ebf1f8de5`.
- Exact-head Cloudflare Pages deployment `4670814d-515e-4cfc-a37e-457335a3ce11` to isolated project `mymoney-next-staging` completed successfully; build and deploy stages passed. Preview: `https://feat-shared-shell-theme-cust.mymoney-next-staging.pages.dev`.
- Exact-head `npm run build` passed (Cloudflare build executes `tsc -b && vite build`). No GitHub Actions workflow runs or status checks are attached to this stacked PR head; ESLint and Vitest execution therefore remain unverified.
- Read-only browser regression on the preceding code head confirmed all ten modules in Customise, shortcut visibility isolation, theme switching and route state, More active state, and standard New loan / Add funds dialogs. It found no visible runtime errors and did not mutate financial records.
- Browser screenshot rate limiting prevented full visual confirmation of dark palette contrast. Browser Back/Forward was not fully verified by automation; a popstate component test has been added but Vitest has not yet been executed.
- User iPhone Safari/Home Screen, desktop and accessibility review remain pending.
- No merge or production release is approved.


## User review correction — 24 December 2026

The first implementation misunderstood two requests and is superseded by the corrections in the latest PR commits:

- On iPhone, editable controls must use a minimum 16px font size to prevent Safari's automatic focus zoom. Do not disable user zoom globally. More-module pages expose a clear Back to More action.
- More remains a permanent navigation item. A single contextual item is retained immediately before the final More tab after a More module has been opened. Visiting More or another permanent tab does not close it; opening a different More module replaces it, and the icon/label match the selected module. It does not replace or hide More, nor create an accumulating set of tabs.
- Dark-mode contrast corrections include secondary/helper copy and Dashboard history/category cards. Manual visual contrast review remains required.
- Dashboard Customise contains Dashboard widgets only. More modules remain reachable from More and are not presented as customisable Dashboard widgets.


### Latest navigation and dark-mode review correction — 24 December 2026

- The four permanent destinations are ordered Home, Activity, Accounts, More, with **More always the final tab**.
- One contextual tab is retained immediately before More once a More module has been opened. Visiting More or another permanent tab does not remove it. Selecting it returns to that module.
- Opening a different module from More replaces the retained contextual tab; no additional tabs accumulate. The contextual tab uses that module's own assigned icon and label in both desktop and mobile navigation.
- Dark-mode Activity summary figures (Income, Expense and related values) must use the primary readable text token at full opacity; supporting labels use the readable muted-text token. The explicit summary-card contrast override is part of PR #196.
- These corrections supersede earlier PR #196 wording that described replacing the fourth navigation slot or rendering the contextual tab only while its module was active. They remain staging-only until exact-head build, automated tests, browser checks and user review are complete. No production or financial behaviour changes are included.


### Exact-head verification update — 24 December 2026

- PR #196 code head `ef4cad9fe11129f9f53b7b3adcfb9845808991e2` completed the Cloudflare Pages `npm run build` successfully (TypeScript project build + Vite production build) and deployed successfully to the isolated `mymoney-next-staging` preview: `https://90cb0ee3.mymoney-next-staging.pages.dev`, deployment `90cb0ee3-a721-448f-b5e9-57d916327cca`.
- Read-only browser regression on the earlier source-equivalent navigation build verified Home / Activity / Accounts / contextual module / More ordering, More-last placement, contextual tab persistence when visiting More, replacement by a second module, correct module-specific icon/label and no visible runtime errors. The automation rendered desktop only; iPhone bottom-tab behaviour remains for user review.
- The first dark-mode browser assessment reported Activity as light despite the theme switch state changing. The latest code now explicitly applies the design-system dark tokens at the shared App shell and gives Activity summary figures explicit high-contrast text. The latest visual contrast still requires confirmation on the preview and on the user's iPhone.
- Vitest and ESLint have not been executed; do not treat the successful production build as a substitute. PR #196 remains draft/open/unmerged. No production or financial data changes occurred.


### PR #196 merge record — 24 December 2026

PR #196 (shared shell, More-last contextual navigation, global appearance and Dashboard-only widget customisation) was approved by the user after staging review and merged into `feat/fm01g-lending-ux-modernisation` on 24 December 2026. Merge commit: `e868eb626921e57ebb2545d9499d9cc6444b37c4`. This is the intended stacked-PR integration into PR #195's feature branch; it is **not** a merge to `staging-next` or production `main`. PR #195 remains the next parent integration step, itself stacked on PR #194. The successful exact-head Pages build and preview review are recorded above; Vitest/ESLint and real-device mobile/theme acceptance were not claimed as automated checks. No financial data or financial rules changed.


## Consolidated automated verification — 24 December 2026

The consolidated App/Lending source-test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102`: TypeScript, ESLint, all unit tests and production build. The preceding run exposed stale test expectations/setup; the follow-up corrected semantic navigation assertions, the jsdom dialog polyfill and the controlled Dashboard theme harness. This verifies automated behavior only. Exact-head `mymoney-next-staging` preview, visual light/dark contrast, Back/Forward browser review, accessibility and iPhone acceptance remain outstanding.
