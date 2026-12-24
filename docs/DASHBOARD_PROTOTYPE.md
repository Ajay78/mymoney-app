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


## Validation checkpoint — 24 December 2026

- Final reviewed code/test head at this checkpoint: d54c914d86826560b5bb1875431358e0eb697f67.
- GitHub Actions run #? for this exact head completed successfully: TypeScript typecheck, ESLint, unit tests and production build all passed. (Run ID 51527669881.)
- Cloudflare Pages deployed the exact same head successfully: https://2daa6e86.mymoney-staging.pages.dev. Dashboard route: https://2daa6e86.mymoney-staging.pages.dev/?showcase=dashboard.
- User visual acceptance and iPhone Safari/Home Screen shortcut review remain open. PR #180 remains unmerged; no production or runtime integration is authorized.