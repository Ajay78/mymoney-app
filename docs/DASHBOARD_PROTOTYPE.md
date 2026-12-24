# Dashboard High-Fidelity Prototype — Staging Design Milestone

**Status:** Prototype implementation on feature branch; not yet reviewed or merged  
**Decision context:** DEC-058 and Dashboard UX Blueprint  
**Target:** `staging-next` via isolated preview only  
**Preview route:** `?showcase=dashboard`  
**Data:** Synthetic illustrative fixtures only

## 1. Purpose and boundary

This milestone turns the approved five-layer Dashboard blueprint into a testable, responsive visual prototype. It is a design artefact, not an operational financial dashboard. It must not read, write, migrate or infer personal financial data.

The prototype reuses the shared design-system primitives and keeps the existing Home / Activity / Accounts / More navigation untouched. The normal app route remains unchanged. No Dashboard runtime integration is included.

## 2. Experience architecture

1. **Financial position:** one hero panel with a clear illustrative position, component breakdown and explicit caveat that liabilities are not connected and the displayed asset sum is not verified net worth.
2. **Monthly money flow:** period selector, four separate measures (income, expenses, investment contributions, surplus) and a compact allocation bar. Surplus follows the established definition: income minus expenses minus investment contributions.
3. **Attention centre:** short actionable-looking reminder list with clear sample labels. No payment, transaction or balance mutation is possible.
4. **Goals and progress:** sample savings-goal and budget progress using the shared accessible ProgressBar component.
5. **Recent activity:** compact rows using the shared TransactionRow pattern, with a small show-more interaction.

A contextual Quick Add sheet demonstrates the intended entry point and transaction-type choices. Its choices intentionally do not open forms or create records.

## 3. Accuracy and presentation safeguards

- Every value is hard-coded synthetic demonstration data and the page is labelled as a design preview.
- Net worth is intentionally labelled **Estimated** and explicitly says liabilities are not connected; the footnote states the shown assets total is before liabilities and not a verified net-worth calculation.
- Bank, Cash Wallet, investments and lending receivable are separate concepts.
- Investment contributions remain separate from expenses.
- Actual balances and future projections are not combined.
- No internal transfer, Lending Pool or linked-interest calculations are simulated.
- Hide/show balances masks displayed amounts only; it does not change source data.
- Quick Add, View all and period controls are prototype interactions only.

## 4. Responsive and accessibility intent

- Mobile-first single-column layout; desktop uses restrained multi-column grouping.
- Supports 320px+ widths, safe content gutters, wrapping amounts and a compact bottom-up action sheet.
- Native select and button controls retain keyboard operation and visible focus behaviour from the shared design system.
- Shared financial components provide semantic status and accessible progress values.
- Reduced-motion preference is respected.
- This prototype is not a WCAG conformance claim. Validate iPhone Safari, Home Screen shortcut, text scaling, keyboard/focus, screen-reader labels and contrast during review.

## 5. Review scenarios

1. Open `?showcase=dashboard` and confirm the page is visibly marked as a concept with synthetic data.
2. Change This month / Previous month / Overall; verify all four flow metrics update together and retain separate investment treatment.
3. Toggle Hide balances; verify all displayed currency values are masked and restored.
4. Open and close Quick Add; verify no form is submitted and no data changes.
5. Expand the dashboard-principles disclosure.
6. Use View all / Show less for recent activity.
7. Check 320px, 375px, 390px, tablet and desktop widths, light theme, browser zoom and reduced motion.
8. Confirm normal app route and `?showcase=design-system` remain unchanged.

## 6. Deferred / separate approval

- Runtime Dashboard integration with real app state or domain projections.
- Financial-position/net-worth formulas and liability source completeness.
- Real attention rules, recurring occurrence status and alert dismissal.
- Real goals/budget data binding and drill-down navigation.
- Quick Add forms and transaction save integration.
- Dashboard customisation/reordering.
- Any navigation, financial-rule, persistence, schema, Worker, D1, OAuth, Google Drive or production changes.

These items require separate parity discovery, implementation scope, testing and user approval. A visual prototype does not establish functional parity or module completion.
