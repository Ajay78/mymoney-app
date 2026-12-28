# My Money — Experience Modernisation & UX Research Plan

**Status:** Approved product direction; research/design programme to be scheduled  
**Date:** 24 December 2026  
**Applies to:** FM-01 My Money Next modernisation and all modules  
**Decision:** DEC-058  
**Implementation status:** This document does not itself authorise UI implementation

## 1. Product ambition

The primary purpose of the My Money migration is product modernisation: a substantially better user experience, modern visual design, clearer information architecture, more intuitive workflows and a dependable technical foundation. Replacing the legacy framework is a means to that end, not the end itself.

My Money should become an exceptionally polished, coherent personal-finance product that helps a person understand and manage their complete financial life. The ambition is to learn from leading finance and fintech products, critically adapt their strongest interaction patterns, and create a more cohesive experience for My Money's own needs. The goal is not to copy a competitor's screens or visual identity.

**Preserve financial behaviour; rethink the experience.** Legacy financial rules, workflows, linked-record effects, settings, data compatibility and edge cases remain the functional baseline. Legacy layout, navigation, presentation and interaction patterns are not automatically requirements. They may be replaced when research and usability design show a better approach, provided the underlying product capability and financial behaviour remain intact.

## 2. Design principles

1. **Premium and purposeful:** strong typography, considered spacing, restrained colour, clear hierarchy, polished states and meaningful motion. Avoid decorative clutter.
2. **Information hierarchy:** surface the most useful information first; reveal advanced detail progressively without hiding important warnings or financial context.
3. **Action-oriented workflows:** make common tasks discoverable and efficient, with contextual actions near the relevant account, borrower, transaction or goal.
4. **Explainable finance:** show how important balances, interest, projections and totals are derived; distinguish actuals, estimates, forecasts and pending values.
5. **Connected product:** modules should share consistent entities and financial context rather than creating duplicate or contradictory records.
6. **Mobile-first, not mobile-only:** iPhone Safari and Home Screen shortcut quality are first-class acceptance requirements; desktop and tablet remain responsive.
7. **Accessible and forgiving:** readable type, touch targets, keyboard support, clear focus, useful empty/error/loading states and safe recovery from mistakes.
8. **Personal control:** support useful customisation where it reduces friction, without making the interface complex to configure.
9. **Trust over automation:** no silent financial mutations or opaque recommendations. Any financial change remains reviewable and explicitly confirmed.
10. **Distinctive, not derivative:** use market research as inspiration, then optimise for My Money's integrated feature set and user workflows.

## 3. Competitive inspiration and research method

Maintain a living reference set rather than selecting one app to imitate. Initial products to study include Monarch Money, Copilot Money, YNAB, Revolut and Groww, alongside other relevant Indian and international finance products discovered during research.

For each product/pattern, record the product, platform, date inspected and source; the specific flow observed; what works and where it creates friction; applicability to My Money and India/mobile considerations; proposed adaptation and expected user benefit; and accessibility, privacy, performance and financial-integrity implications.

Research should cover navigation, dashboards, account and transaction discovery, budgets, goals, investment/wealth views, lending/loans, reports, onboarding, forms, search, alerts, settings and recovery. Do not reproduce proprietary branding, assets, copy or distinctive screen designs. Competitor features must be independently verified before being described as current.

## 4. Shared design system

Establish reusable foundations before large-scale page-by-page restyling:
- Design tokens: colour roles, typography scale, spacing, radii, elevation, borders and motion.
- Layout primitives: page shells, responsive grids, content widths and safe-area handling.
- Navigation: primary navigation, More hierarchy, contextual navigation and back behaviour.
- Components: cards, metrics, charts, lists, tables, filters, search, forms, validation, dialogs/sheets, menus, toasts and confirmation states.
- Data states: loading, empty, partial, stale, unavailable, invalid, warning and success.
- Interaction rules: touch target sizes, focus/keyboard behaviour, scrolling, sticky actions and modal sizing.
- Chart rules: accessible labels, meaningful scales, source-data drill-down and explicit actual/forecast distinction.

Avoid adding primary bottom tabs without a compelling, approved information-architecture reason. Keep More as the final primary destination unless a later design review approves a change.

## 5. Module experience directions

These are design goals, not completed specifications or implementation approvals.

| Area | Experience direction |
|---|---|
| Dashboard | Personal financial command centre: net worth, cash flow, financial health, key obligations, goals and contextual quick actions; configurable/collapsible cards without overload. |
| Transactions / Activity | Search-first discovery, clear grouped timeline, strong filters, concise rows, contextual details/editing and readable audit history. |
| Accounts / Cash | Clear available/current balance distinctions, account identity, recent activity and transparent balance explanations. |
| Personal Lending / Pool | Lending overview, borrower profiles and timelines, clear principal/interest position, Pool movement history and fast repayment/funding actions. |
| Budgets / Goals | Progress and spending pace, forecast remaining budget, milestones and clear drill-down to contributing records. |
| Wealth / Investments | Allocation, invested value versus current valuation, performance context and manual valuation updates without requiring live-market dependencies. |
| Loans / Commitments | Principal versus interest, payment schedule and status, actual versus estimated values, upcoming commitments and history. |
| Analytics / Reports | Actionable visual analysis, date/category drill-down and exportable evidence without overwhelming dashboards. |
| Settings / Data Health | Understandable configuration, backup/recovery status, diagnostics and safe maintenance flows. |

## 6. Required design deliverables

Before a module's major visual implementation:
1. Current-state feature and workflow inventory against the legacy product and current Next implementation.
2. Competitive pattern research with dated references and evidence.
3. User journeys, information architecture and key interaction flows.
4. Low-fidelity structure and high-fidelity responsive visual prototypes for important states.
5. Component/token mapping to the shared design system.
6. Preserve / Improve / New / Change / Deferred classification for every relevant capability.
7. Accessibility, responsive, empty/error/loading and edge-state review.
8. Acceptance criteria and a parity/regression scenario matrix.

For the programme foundation, create a reusable design-system specification and a cross-module research backlog. Start with the Dashboard as the first major visual milestone, while respecting the approved technical/data-isolation foundation. Lending workspace redesign follows its functional integration and user acceptance; do not treat PR #175 as completed legacy parity.

## 7. Delivery and quality gates

- Continue staging-first on the isolated synthetic-data workspace.
- Keep production main, real financial data, Worker, D1, OAuth, Google Drive backup and Cloudflare configuration outside unrelated UI/design work.
- Design and implementation must not silently change financial rules, persisted data, schemas, backup semantics or linked-record behaviour.
- Preserve the existing module parity process under DEC-036. A new UI can reorganise or combine screens, but must retain all required capabilities and their safeguards.
- Validate common, empty, error, boundary, historical and linked-record scenarios; test narrow iPhone, Home Screen shortcut and desktop layouts.
- Verify keyboard/focus and accessible labelling in addition to visual appearance.
- Run exact-head typecheck, lint, tests and production build; verify the exact staging deployment.
- Obtain user staging acceptance and explicit merge approval. Documentation reconciliation is mandatory after every PR.
- Do not claim a module complete while parity, runtime or responsive acceptance gaps remain.

## 8. Success measures

- Common tasks require fewer steps without losing safeguards.
- Users can find key financial information quickly and understand how it was calculated.
- Important details remain readable at real iPhone widths without horizontal overflow or awkward scrolling.
- Search, filtering and drill-down reduce time to locate records.
- Users can distinguish actual, projected, estimated, pending and historical values.
- Existing feature parity and financial regression suites remain green.
- Accessibility, responsiveness, performance and perceived polish improve together.
- The product feels coherent across modules rather than like separate mini-apps.

## 9. Scope boundary

This plan approves the product direction and research/design planning. It does not approve a specific visual implementation, financial-rule change, navigation/tab change, data/schema migration, production cutover, external service integration or infrastructure modification. Each material implementation slice still requires a scoped proposal and the established staging/review/approval process.

## 10. Initial sequencing

1. Competitive UX research and shared design-system foundation.
2. Dashboard information architecture and visual prototype — first major visual milestone.
3. Complete and validate the in-progress Lending workspace; then redesign its overview and borrower journeys.
4. Transactions / Activity and Accounts.
5. Budgets, Goals, Wealth, Loans, Analytics and Settings, prioritised through research and dependencies.
6. Cross-module polish, accessibility, performance and end-to-end regression.

The sequence is a planning direction, not permission to bypass current open-PR acceptance or financial-domain dependencies.
