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




## Follow-up usability refinement — 24 December 2026

A follow-up refinement on PR #180 adds a preview-only section customiser (show/hide the five approved layers, reset layout), a transparent calculation-based insight example, a selectable Quick Capture concept that explains the next step without creating records, dynamic localised date text and complete financial-amount masking for the sample goals. It adds tests for the new interactions. No AI model or advice is claimed; the insight is deterministic and explicitly labelled illustrative. No preferences are persisted.

The supplied `797359ed.mymoney-staging.pages.dev` host belongs to the legacy Pages project and serves the legacy application. The correct project is `mymoney-next-staging`, configured with root `frontend-next`, build command `npm run build`, output `dist`. Exact code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` passed GitHub Actions run `51531126791` (typecheck, lint, unit tests, production build). Cloudflare Pages deployed the exact code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` successfully at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard. The deployed content was checked and showed the revised Dashboard and transparent insight preview. Later PR commits are documentation-only. PR #180 remains open and unmerged.


## Theme refinement — 24 December 2026

The user accepted the revised visual direction as better than the previous Dashboard and requested a dark-mode switching option. PR #180 now adds an explicit Light/Dark switch in the prototype header. Both palettes are separately designed, including card surfaces, hierarchy, muted text, borders, attention panel, progress visuals, insight panel, activity feed and Quick Capture sheet. The hero retains its own dark identity in both themes. The switch exposes an accessible label and pressed state; the initial theme is Light and the selection is in-memory only.

This is limited to the isolated synthetic-data prototype. No global theme provider, persisted preference, system-theme detection or runtime integration is included. The implementation is covered by a focused toggle test. Device review must validate the dark palette on iPhone Safari/Home Screen shortcut, including contrast and small-screen header fit.


## Theme-switch validation — 24 December 2026

The Light/Dark switch was verified in the deployed preview. Browser automation successfully switched both directions and confirmed the accessible name changes and overall dark background/light text treatment. The exact code/test head `741ac747a790cf619f94f0a171a620fc1847b2f7` passed GitHub Actions run `51533653722` (typecheck, ESLint, unit tests and production build) and was deployed successfully to `mymoney-next-staging` at https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard. A 375px viewport could not be emulated by the browser tool, so iPhone device review remains outstanding. PR #180 remains open and unmerged.


## User device acceptance checkpoint — 24 December 2026

The user confirmed the deployed preview and Light/Dark switch are working on their iPhone. This validates the requested theme interaction on the user's device. No specific defect was reported. Full responsive and accessibility coverage across all Dashboard states remains a future quality task; the current theme switch remains local, non-persistent prototype state.
