# Dashboard Visual Revision 2

**Status:** Revised prototype on open PR #180; not merged or accepted  
**Decision context:** DEC-058 and Dashboard UX Blueprint  
**Route:** ?showcase=dashboard  
**Data:** Synthetic illustrative fixtures only

## Why revision 2 exists

The first implementation was a separate route but repeated the existing dashboard's familiar structure: generic page heading, four metric cards, balance strip, chart panels, reminders and activity list. The user correctly observed that this did not feel like a meaningful product redesign. Revision 2 changes the visual grammar and composition rather than applying cosmetic colour changes to the same card layout.

## Experience direction

- **Distinctive financial-position stage:** deep ink/navy surface, oversized total-assets figure, compact asset-mix visual and explicit data-quality caveat. Assets are not presented as verified net worth because liabilities are not connected.
- **Asset breakdown:** compact, colour-keyed strip for bank accounts, investments, cash wallet and lending receivable. These remain distinct asset classes.
- **Money-flow story:** one visual allocation track for expenses, investment contributions and surplus, with period selector and clear arithmetic. Investments remain separate from expenses.
- **Priority rail:** contrasting warm-toned “On your radar” area for sample reminders/goals, not a generic stack of alert cards.
- **Goal progress:** two compact progress rows.
- **Activity feed:** editorial timeline-style list with concise metadata, dates and signed amounts.
- **Quick capture concept:** clearly non-functional overlay; no record creation or financial mutation.

## Visual system

- Warm mineral canvas, dark ink hero, restrained lime/blue/amber/violet data accents.
- Stronger typographic contrast and fewer repeated rounded-card surfaces.
- Asymmetric desktop composition; deliberate single-column mobile flow.
- Compact controls, readable amounts, touch-friendly actions, safe gutters and reduced-motion handling.
- A proposed visual direction, not a final brand-system lock.

## Accuracy and safety

- All amounts, dates, reminders, goals and activity rows are synthetic fixtures.
- No personal financial data, localStorage, backend, API or live app state is accessed.
- Hero says **Estimated total assets**, not verified net worth. Liabilities are explicitly not connected.
- Allocation visual is illustrative only and does not simulate a financial ledger.
- Income, expenses, investment contributions and surplus remain separate. Surplus is income minus expenses minus investment contributions.
- Actual balances and future projections are not combined.
- No Lending Pool, linked-interest, transfer or recurring-payment calculation is simulated.
- Hide/show masks displayed amounts only.
- Period selector, activity expansion and Quick Add are showcase-only interactions.

## Review and acceptance

1. Open the exact-head Pages preview at ?showcase=dashboard; confirm it is clearly a different composition from the existing app.
2. Review the dark financial-position hero and asset mix; confirm the liability caveat is prominent.
3. Switch This month / Previous month / Overall and verify flow values change together.
4. Hide and restore balances.
5. Review priority rail, goals and activity timeline.
6. Open and close Quick Add; confirm no form or record is created.
7. Test 320px, 375px, 390px, tablet and desktop widths, browser zoom, text scaling, keyboard/focus and reduced motion on iPhone Safari/Home Screen shortcut.
8. Confirm ordinary app route and design-system showcase remain unchanged.

## Deferred — separate scope and approval required

- Runtime Dashboard integration with actual app state/domain projections.
- Verified financial-position/net-worth formulas and liability source completeness.
- Real attention rules, recurring occurrence status, alert dismissal and drill-down navigation.
- Real goals/budget data binding and navigation.
- Functional Quick Add forms and save integration.
- Dashboard customisation/reordering.
- Navigation, financial-rule, schema/persistence migration, Worker, D1, OAuth, Google Drive, Cloudflare infrastructure or production main changes.

A visual prototype is not proof of functional parity or module completion. PR #180 remains open and unmerged until exact-head CI, staging preview, device review and explicit user acceptance are complete.




## Usability refinement and delivery checkpoint — 24 December 2026

PR #180 remains open and unmerged. The preview routing issue was traced to using the legacy Pages project `mymoney-staging` (repository root, no build command) instead of the Next frontend project `mymoney-next-staging` (root directory `frontend-next`, command `npm run build`, output `dist`). Both projects are separate; the latter correctly serves the concept route. Never use a `mymoney-staging.pages.dev` URL for this prototype.

The next usability refinement adds:
- A responsive section-customisation panel that lets a reviewer show/hide the five Dashboard layers and reset the layout. Preferences are in-memory preview state only and are not persisted.
- A transparent, deterministic money-insight example derived from the selected period's illustrative surplus divided by income. It is explicitly labelled as an insight preview, not AI advice.
- A Quick Capture concept that lets the reviewer select an action and see the intended next-step explanation. It does not open a transaction form, accept financial data or save records.
- Dynamic localised date text and masking for financial amounts in goals as well as other displayed balances.
- Tests for customisation, insight arithmetic presentation and Quick Capture selection.

All data remains synthetic. No live ledger, AI model, backend, localStorage, account state, navigation, financial rules or persistence is used. Real AI explanations, personalisation persistence, real reminders, Quick Add forms and Dashboard data binding remain deferred. This prototype does not establish functional parity.

Code/test checkpoint: `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2`; GitHub Actions run `51531126791` passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages deployed this exact code/test head successfully in project `mymoney-next-staging` at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard. The deployment was built from commit `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2`; documentation-only commits later advanced the PR head without changing the Dashboard source or tests. The deployed page content was independently checked and showed the revised composition and insight preview. PR #180 remains unmerged pending device review and explicit user acceptance.


## Light / Dark theme review — 24 December 2026

Following user review, the Dashboard prototype now includes an explicit header switch between Light and Dark themes. Both palettes are authored intentionally: the dark palette uses deep slate surfaces, adjusted text/border contrast, subdued semantic panels and retained data-visualisation accents; it is not a CSS inversion or filter. The choice is component-local preview state and resets on reload. No browser storage, OS preference detection, global app theme provider or persisted user setting is introduced. Tests cover default Light, switching to Dark, accessible pressed state and switching back. This is a prototype interaction, not yet the application-wide theme-setting implementation.

Further design review should assess readability at iPhone brightness levels, contrast, focus visibility, charts/data colours, modals and all modules before deciding on a product-wide theme contract. A future app-level setting may offer Light / Dark / System and persist the user's choice, but that is a separate scope decision.


## Theme-switch validation checkpoint — 24 December 2026

Exact code/test head: `741ac747a790cf619f94f0a171a620fc1847b2f7`.

- GitHub Actions run `51533653722` completed successfully: TypeScript typecheck, ESLint, unit tests and production build all passed.
- Cloudflare Pages project `mymoney-next-staging` deployed the exact code/test head successfully as preview `eac147db`: https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard
- Browser verification confirmed the Dashboard concept loaded; Light → Dark and Dark → Light both worked; labels and accessible names updated correctly; dark backgrounds/light text were observed across the page. No data was submitted or changed.
- Browser automation could not emulate a 375px viewport. iPhone Safari/Home Screen shortcut review remains required, especially header fit and contrast at narrow widths.
- The exact code/test head is validated; PR #180 remains open and unmerged. The preview is synthetic-only and no production or app-wide theme setting was changed.


## User iPhone validation — 24 December 2026

The user has now confirmed that the preview is working on their iPhone, including the Light/Dark switching interaction. This closes the previously outstanding basic device check for the theme control. It is user-reported validation, not a substitute for a full responsive/accessibility regression across every Dashboard state. No defect was reported. The prototype remains synthetic-data-only and preview-state-only; the theme selection still resets on reload.

## Status reconciliation — 24 December 2026

The historical status statements above describing PR #180 as open/unmerged are superseded. PR #180 was merged to `staging-next` as commit `e9588a989e008080606f2a739179850e6162d1d8`. The Dashboard remains an **isolated synthetic-data prototype**, not the default live Dashboard and not a real-data-connected implementation. PR #181 (`fix/dashboard-prototype-route`) is the separate open route-integration fix, targeting `staging-next` from head `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9`; it has not been merged as of this documentation baseline. The prototype's iPhone visual/theme review does not establish full responsive/accessibility coverage, functional parity or acceptance of all future Dashboard integration work. See [Product-wide Modernisation Programme](PRODUCT_WIDE_MODERNISATION_PROGRAM.md): Dashboard is the first visual milestone within a programme covering every My Money module.


## PR #183 — route verification and scope reconciliation — 24 December 2026

PR #180 already introduced the showcase route in frontend-next/src/main.tsx: the entrypoint selects DashboardPrototype only when ?showcase=dashboard is present, while the normal root route continues to render App. This was verified in the merged PR #180 baseline e9588a989e008080606f2a739179850e6162d1d8 and again on the PR #183 staging preview. The additional App.tsx wrapper proposed in PR #181/#183 was redundant and has been removed from the PR #183 branch.

The preview at https://d7e4828f.mymoney-next-staging.pages.dev/?showcase=dashboard passed browser checks for concept content, Light/Dark switching, layout customisation, Quick Capture selection/close without submission, and normal-root-route isolation. Exact-head CI run 51539451301 and Pages deployment for head 525657d5a67505299c98e4e1e0242938d4bb9ddc passed before documentation reconciliation. PR #183 is now documentation-only; it records DEC-059 and the verified existing route, not a new routing implementation. PR #181 remains stale/open and should not be merged.

Scope distinction: The route is integrated; the Dashboard is still a synthetic-data concept, not the default live-data Dashboard. Runtime read-only binding to the staging workspace/projections, real navigation/Quick Add handoff, and source availability states remain outstanding. Dashboard module completion is not claimed.


## PR #184 — read-only staging workspace integration — 24 December 2026

PR #184 (feat: integrate Dashboard with staging workspace projections) implements DEC-059 on the current staging base. The Dashboard now subscribes to the browser-local WorkspaceSnapshot and uses a pure selector backed by the approved D3 Lending/Pool projection. It derives date-effective tracked account balances, period income/expenses/investment contributions/surplus and recent transaction/lending-principal activity. Future-dated records are excluded from actual period totals and recent activity. The Lending Pool is displayed separately from account totals. Goals, commitments/alerts, portfolio valuations and liabilities are explicitly marked not connected rather than fabricated. Quick Capture and header navigation hand off to existing Activity/Accounts routes; the Dashboard itself has no parallel write/save path.

Focused tests cover sample workspace values, period boundaries/future dates, exactly-once matched Lending interest, separate Pool balances, empty states, masking, theme, layout, workspace subscription updates and Activity/Accounts handoff URLs. Exact-head Actions run 51540750890 is in progress at the checkpoint; no exact-head CI pass, Pages deployment or user acceptance is claimed yet. PR #184 remains open/unmerged. Staging synthetic data only; no financial rule, source-record, persistence-command, schema, Worker/D1/OAuth/Drive, Cloudflare infrastructure or production change.

PR #183 was closed unmerged as superseded by PR #184. PR #180 remains the original route implementation in main.tsx; PR #181 is stale/open and must not be merged.


### PR #181 / #183 closure reconciliation — 24 December 2026

PR #181 was closed unmerged after confirming the showcase route already exists in the merged PR #180 entrypoint (main.tsx); its extra App.tsx wrapper was redundant. PR #183 was also closed unmerged as a documentation-only superseded branch. No changes from either PR were merged. PR #184 carries the documentation reconciliation and DEC-059 runtime implementation.


### PR #184 exact-code-head verification — 24 December 2026

Code head 1fa8c70769d1fd68e2406806ecc4189b97fec115 passed GitHub Actions run 51541341260: TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages project mymoney-next-staging deployed that exact code head successfully at https://ef349bc6.mymoney-next-staging.pages.dev/?showcase=dashboard (deployment ef349bc6-580a-40dd-817f-063fe96affda). Browser verification on that exact deployment confirmed all seeded staging values (tracked accounts ₹2,43,150; bank ₹2,34,500; Cash Wallet ₹8,650; current-month income ₹50,000; expenses ₹15,500; surplus ₹34,500), no legacy illustrative ₹5,83,550 or sample reminders/goals, correct not-net-worth and Pool separation labels, unavailable states, balance masking, Light/Dark, layout customisation, Quick Capture handoff without saving, and Activity/Accounts navigation. No financial record was created, edited, deleted or submitted. User's iPhone/Home Screen review and explicit staging acceptance remain pending. PR #184 remains open/unmerged pending user review and separate merge approval.



## Default staging Home integration — PR #187 — 24 December 2026

The user authorised making the PR #184 workspace-backed Dashboard the normal Home route on staging. PR #187 does this without changing the Dashboard's read-only selector/projections: App's default Dashboard section renders the workspace-backed component, and primary navigation uses the shared App state for Home, Activity, Accounts and More. A safe-area-aware mobile bottom bar is added for iPhone use. The explicit showcase route remains supported and the standalone component retains a URL-based navigation fallback.

**Verification:** exact head `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86`; Actions run `51547119904` passed typecheck, lint, unit tests and build; Pages deployment `32d93121-a3a5-46bf-ae85-53432196c20b` succeeded at https://32d93121.mymoney-next-staging.pages.dev/ . Browser run `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` confirmed normal-root routing, workspace-derived balances/flows, disclaimers, no legacy sample figures, Dashboard controls and Activity/Accounts/More navigation; no financial records were modified. The browser tool could not emulate a 375px iPhone viewport or visually inspect safe-area inset handling. User iPhone Safari/Home Screen review and explicit staging acceptance remain open. PR #187 is unmerged; no production change is authorised.


### Dashboard control placement refinement — 24 December 2026

Following the user's review, the generic three-dot control has been removed. The brand header is intentionally quiet (brand plus staging marker only). Balance masking is now a contextual eye control inside the Financial Position card; Dashboard section visibility is opened by a labelled Customize action beside the Dashboard introduction. The Customize panel includes the current preview appearance toggle and section visibility/reset controls. Theme is still local to this Dashboard preview; promoting Light/Dark/System to a persistent app-wide preference belongs to the Settings & Platform milestone and must not be represented as complete here. No financial behaviour or record-write paths change.


### Dashboard-wide Hide/Show control — 24 December 2026

The privacy toggle is a Dashboard-level control, not part of Financial Position. Its placement is beside the introduction actions, in the order **Add a record → Hide/Show → Customize**. It remains available even when Financial Position is unchecked in Customize. When enabled, it masks every rendered monetary amount across visible Dashboard sections (account balances, money-flow totals/breakdown/insight and recent-activity amounts) while retaining dates, labels, descriptions, counts and percentage context. It is display-only: calculations, projections, source records and other modules are unchanged. Customize controls section visibility independently and must not reset the privacy state. The global preference is currently component-local preview state and is not represented as persisted or app-wide.


### Hide/Show refinement verification — 24 December 2026

The implementation commit `413b9794e2ca00b38964f0b17393efbdeed2f960` passed GitHub Actions run `51553474815`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The subsequent branch-head commits are documentation-only. The matching code was deployed successfully in Pages preview `https://c2314a9b.mymoney-next-staging.pages.dev/` (deployment `c2314a9b-3630-4bf9-ae96-39ffd9bb60e0`, commit `22e9aad4a5f8e1fc436a8dc4fa58659350047b41`). Browser verification run `eda99bd7-4ccf-4fea-8eba-5ae5a4b0d933` confirmed action order, masking of all visible monetary values, Hide/Show availability and operation with Financial Position hidden, independent section visibility/reset, and Quick Capture no-save handoff. No financial records were changed. The browser could not explicitly set a mobile viewport; actual iPhone Safari/Home Screen review remains pending. PR #187 remains open/unmerged pending user staging acceptance and explicit merge approval.


### Legacy Dashboard comparison audit — 24 December 2026

Compared the current workspace-backed Dashboard preview with the earlier reference preview `a4dc21f5.mymoney-next-staging.pages.dev`. The older screen had a six-month income/expense chart, category-spend breakdown, four summary metrics, a Coming Up payments panel, expandable Financial Health, a five-part balance strip, and a persistent workspace navigation/sidebar. The newer screen improves privacy masking, section customisation, the Financial Position composition, explicit read-only/data-quality messaging, and avoids presenting unverified sample values as personal financial facts.

**Important provenance finding:** the earlier Dashboard implementation in `frontend-next/src/App.tsx` contains hard-coded illustrative `overallTotals`, `monthlyTotals`, `categories`, `activity`, and `upcoming` fixtures. Those figures and reminder rows are not a valid data source and must not be copied into the workspace-backed Dashboard. The older visual capabilities are useful parity references, but must be rebuilt from canonical workspace records and module projections.

**Parity gaps to carry forward (not silently dropped):**
- Six-month cash-flow trend: derive monthly income/expense aggregates from dated canonical transactions; no hard-coded historical series.
- Category spending breakdown: aggregate expense transactions by their real category; handle uncategorised/invalid categories transparently.
- Upcoming commitments and Financial Health: integrate only after Payments & Recurring and Budgets/Goals provide canonical, date-aware data; never invent due items or status.
- Full asset/lending context: reconcile investment holdings, lending receivable and liabilities through the appropriate Investments, Lending and Wealth projections; keep Lending Pool separate and avoid double-counting account balances, receivables or invested cash.
- Navigation continuity: ensure Home, Activity, Accounts and More are consistently reachable on desktop and mobile without adding duplicate navigation systems.
- Period context: the flow heading is now period-aware ("Your month, decoded" for monthly periods; "Your money, decoded" for Overall).

The previous version's demo-only values (including its sample category percentages, sample upcoming payments, sample investment valuation and sample total assets) are expressly excluded from production-like staging data. The Dashboard remains read-only; these parity capabilities require separate selector/domain tests and source-module integration before they can be represented as live figures.


### Dashboard UX follow-up — 24 December 2026

The Customize panel now has an explicit accessible close control and Escape-key dismissal. The privacy action label reflects the next action: **Hide amounts** while values are visible and **Show amounts** while values are masked. The Overall period heading reads "Your money, decoded" rather than the month-specific heading. These are display-only refinements and do not change data or financial rules.


### Dashboard follow-up UX verification — 24 December 2026

Current branch head `a30fc73f0dfd997aa7e0279d5161ab4e02b2ffe5) passed GitHub Actions run `51555383553`: TypeScript typecheck, ESLint, all unit tests and production build. A preceding intermediate run failed because the App-level accessibility test still expected the old "Hide balances" label; the assertion was corrected to "Hide amounts"/"Show amounts", and the final run passed.

Exact-head Pages preview `https://f53c1ee3.mymoney-next-staging.pages.dev/` deployed successfully (deployment `f53c1ee3-3e23-4770-a843-5eab25c52843`). Browser smoke run `eefe3bc3-7511-4644-bb9d-c9182d66e3d9` passed all four exact-head checks: Customize close button, Escape dismissal, dynamic privacy action label, and Overall-specific heading. A prior preview browser run `72dbac7f-fd5c-42b7-8aab-4a9a67e275ae` additionally verified Customize reopen/section toggles and no data mutation. Exact viewport dimensions could not be obtained; real iPhone Safari/Home Screen and safe-area review remain outstanding. PR #187 remains open and unmerged pending user acceptance.


### iPhone privacy-button fit refinement — 24 December 2026

During the user's iPhone review of the staging Home Dashboard, the Hide amounts / Show amounts label was observed extending beyond its button. The mobile three-action grid has been rebalanced to give the privacy action adequate width, with tighter icon/text spacing and box-sizing constraints at narrow widths. The control order remains Add a record → Hide/Show → Customize; accessible action labels and privacy behaviour are unchanged. This is a presentation-only correction with no data or financial-rule impact. Verify on the updated exact-head staging preview, including narrow iPhone widths.


### Canonical-data cash-flow and category parity — 24 December 2026

EN-DASH-01 and EN-DASH-02 implementation slice (branch `feat/dashboard-cashflow-category-parity`): the Dashboard now derives a six-calendar-month income/expense trend and selected-period expense-category breakdown from canonical workspace transactions. The six-month view includes zero-activity months and labels the current month as partial through the Dashboard as-of date. Only valid dated Income and Expense records through that date are counted; transfers and investment contributions are excluded. Category labels are trimmed, blank labels are grouped as **Uncategorised**, and categories are sorted by amount. The displayed category sum is compared with the existing Dashboard expense projection; any mismatch is disclosed instead of hidden. Both visualisations are read-only and inherit Dashboard-wide amount masking. No source records, financial rules, persistence or backend are changed. Automated tests cover the current-month partial label, canonical sample data and category reconciliation; exact-head CI and staging deployment evidence must be appended after execution.

### EN-DASH-01 / EN-DASH-02 staging preview verification — 24 December 2026

Exact branch head `6e33b0c899d387e0168093b368030218af92cc4a` deployed successfully to https://4569ac3a.mymoney-next-staging.pages.dev/ (Cloudflare Pages deployment `4569ac3a`). Browser verification run `18c46838-5a90-41b5-be21-3a36bf0ab8b0` passed: six months (Jul–Dec 2026), current month marked To date through 2026-12-24, both income/expense series, recorded Household category, category-to-expense reconciliation message and no visible runtime errors. The browser used the staging sample workspace (₹50,000 income and ₹15,500 expenses in December); these values are not production/user data. No records were created, edited or deleted. The repository's Frontend Next verification workflow only triggers for pull requests targeting `staging-next`; because PR #188 is deliberately stacked on PR #187, automated TypeScript/lint/unit/build checks are pending until #187 merges and #188 is retargeted. PR #188 remains open/unmerged; do not treat browser verification as a substitute for CI.

### EN-DASH-01 / EN-DASH-02 automated verification — 24 December 2026

Final verification head `a3cd482c9fb8340926fddf8a7c8d5bfa1ec09371` passed GitHub Actions run `51560753454`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The initial test run exposed two test-selector assumptions (reconciliation text split across nodes, and ₹15,500 now appears in multiple valid places after adding the category view); both tests were corrected without changing application calculations, and the final run passed. The app-code preview remains the successful deployment at https://4569ac3a.mymoney-next-staging.pages.dev/ for app-code head `6e33b0c899d387e0168093b368030218af92cc4a`; subsequent commits were test/documentation only. A separate Cloudflare Workers build check for `docs-fm03-isolation-audit-2026-12-23` reported failure and is outside this PR's app scope; no Worker code/configuration was changed.