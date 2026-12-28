# My Money — Competitive UX Research & Dashboard Experience Blueprint

**Status:** Research and design proposal; ready for design review  
**Date:** 24 December 2026  
**Decision context:** DEC-058  
**Target:** My Money Next, staging-only design work  
**Implementation status:** No runtime UI implementation is included or authorised by this document

## 1. Executive direction

The first visual milestone should not be a cosmetic reskin of the current dashboard. It should turn Home into a useful personal-finance command centre: a calm, high-signal view that answers:

1. Where do I stand financially today?
2. How is money moving this month?
3. What needs my attention soon?
4. Am I progressing toward my goals?
5. What changed recently?

The experience should feel premium and distinctive, not like a collage of competitor widgets. Use a small number of strong information layers, excellent typography and spacing, purposeful charts, contextual actions and progressive disclosure. The user should be able to understand the important picture in seconds and drill into the underlying records when needed.

## 2. Competitive research snapshot

Research checked 24 December 2026. Product capabilities vary by country, platform, subscription and rollout; this is a pattern study, not a claim that every feature is available to every user.

| Reference product | Verified pattern | What My Money should learn | What not to copy / adapt |
|---|---|---|---|
| Monarch Money | Customisable dashboard widgets; unified view of net worth, transactions, budget progress, investments and upcoming expenses; searchable transactions and reports. Sources: https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-with-Monarch and https://www.monarch.com/ | Let users prioritise a few dashboard modules; unify the financial picture; make reports and upcoming commitments discoverable. | Do not create a dense widget wall. Keep My Money's simpler navigation and local/manual data model. |
| Copilot Money | Dashboard spending pace compared with an ideal pace, free-to-spend indicator and upcoming recurring items. Sources: https://help.copilot.money/en/articles/6045480-dashboard-tab-overview and https://www.copilot.money/faq | Show pace and context, not only totals. Upcoming obligations should be visible before they become surprises. | Its account aggregation and market integrations are not prerequisites for My Money. No unsupported "free to spend" calculation: derive only when budget/recurring data is sufficient and label assumptions. |
| YNAB | Goal targets show progress and required contributions; mobile Home focuses on priorities and actions; searchable Spending and dedicated account spaces. Sources: https://www.ynab.com/features/goal-tracking and https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg | Goals should explain the next useful contribution; home should surface items needing action; search should be a first-class route to records. | Do not impose YNAB's envelope-budgeting philosophy or terminology on My Money. |
| Revolut | Analytics dashboard separates spending, income, cash flow and total wealth; charts support multiple time ranges, category breakdown and comparisons. Sources: https://help.revolut.com/en-IN/help/accounts/budgeting-and-analytics/what-is-the-analytics-dashboard/ and https://help.revolut.com/en-IN/help/accounts/budgeting-and-analytics/how-can-i-see-my-spending-and-income-analytics/ | Provide coherent analytics with period controls, comparisons and drill-down; distinguish money-in, money-out and wealth. | Avoid overloading Home with every analytics control. Keep deep exploration in Reports. |
| Groww | Investment-first product reference, relevant to Indian investors and portfolio discovery. Public product reference: https://groww.in/ | Study its investment information hierarchy and simple portfolio discovery when conducting the dedicated Wealth/Investments design pass. | Do not infer or hardcode Groww-specific UI behaviour from marketing pages; inspect current product flows before adopting a concrete pattern. |

### Research conclusions

- The strongest common pattern is a unified overview with clear routes to detail, not a single giant page containing every feature.
- Customisation is useful only after a strong default hierarchy exists.
- Spending pace, upcoming commitments and goal progress add decision value beyond static totals.
- Search and drill-down should make every summary traceable to underlying records.
- India-specific requirements matter: INR formatting, UPI/cash flows, multiple bank accounts, credit-card obligations, manual investment valuation and personal lending.
- My Money's differentiator can be its connected personal-finance model: accounts and Cash Wallet, investments, loans/commitments, personal lending and the Lending Pool in one coherent view—without requiring market feeds or automatic bank aggregation.

## 3. Current Next baseline and design opportunity

The current `frontend-next/src/App.tsx` dashboard is a synthetic-data prototype with Overall/Monthly selection, four income/expense/investment/surplus cards, a current-balance strip, cash-flow chart, category/activity and upcoming items. The primary navigation is Home, Activity, Accounts and More. The current values and several labels are demo constants, not a live financial-data contract.

Design implications:
- Retain the useful period control, cash-flow concept, current-balance context and recent/upcoming information.
- Replace the flat KPI-first hierarchy with a more meaningful financial snapshot and a clearer "what needs attention" layer.
- Do not build the final design around the current hardcoded demo values or assume every summary is already backed by a complete domain projection.
- Reuse and evolve the existing design-system tokens/components in `frontend-next/src/design-system/`; do not start an unrelated visual system.
- Keep Home / Activity / Accounts / More and More as the last primary destination. Do not add another bottom tab as part of this design.

## 4. Proposed Dashboard information architecture

### Layer A — Page header and context

- Greeting/title with concise date context.
- Current period selector: This month / Previous month / Overall, with a clear custom-range route in Reports if needed.
- Compact refresh/status affordance only where data freshness is meaningful.
- Quick Add action, with common transaction types in a small action sheet or menu.
- Privacy-conscious hide/show balances control if feasible across the product.

### Layer B — Financial position hero

A single high-quality summary card, not four competing hero cards.

Primary number: **Net worth / financial position**, only when all included asset and liability classes are supported and their valuation dates/status are clear.

Supporting breakdown:
- Liquid money: bank accounts plus separate Cash Wallet.
- Investments: manually maintained current valuation, with valuation date.
- Lending receivable: principal outstanding, not principal originally lent.
- Liabilities: lender/card balances only where actual or explicitly estimated values exist.

Rules:
- Do not double-count internal transfers, Lending Pool funds or linked interest income.
- Distinguish actual, user-entered estimate, derived value and stale/manual valuation.
- Show a breakdown route to Wealth / Accounts.
- If net worth cannot be calculated reliably, show the available supported components and explain what is missing rather than inventing a total.

### Layer C — Monthly money flow

Use a compact visual with four clear concepts:
- Income received.
- Expenses spent.
- Investment contributions (separate from expenses).
- Remaining surplus = income minus expenses minus investment contributions, matching the existing product definition.

Add a trend comparison only when comparable period data exists. A chart should answer a question (e.g. income versus expenses over six months), support accessible labels and drill down to source transactions. Do not use decorative charts without a decision purpose.

### Layer D — Attention centre

A short ranked list of actionable items:
- Upcoming payment commitments and recurring items.
- Overdue/unpaid items where status is known.
- Account balance warnings or pending review states.
- Budget threshold alerts.
- Data-health findings only when actionable and not already dismissed/reviewed.

Each item explains why it appears and opens the relevant record/workspace. No automatic payments, transaction creation or balance mutations. Empty state should say there is nothing requiring attention, not fill the space with noise.

### Layer E — Goals and progress

Show a small selection of active savings goals and budget progress:
- Current amount, target and completion.
- Next contribution / pace only when enough data exists to calculate it.
- Budget spent, remaining and period.
- Tap through to full Goals or Budgets.

Allow collapse/reorder or a simple "show more" treatment later; do not introduce complex customisation before default usability is proven.

### Layer F — Recent activity

A compact, readable list of recent transactions:
- Merchant/title, category, account/payment mode, date and amount.
- Distinct styling for income, expense, investment and transfer.
- One-tap details; editing remains in Activity.
- Search or "View all activity" route.
- Preserve transfer pair/link semantics and linked Lending/interest context.

## 5. Mobile and desktop composition

### iPhone first

Recommended order:
1. Header, period and Add.
2. Financial position hero.
3. Monthly money flow.
4. Attention centre.
5. Goals/budget progress.
6. Recent activity.

Use a single-column reading flow, compact but comfortable card padding, readable currency values, no horizontal scrolling and no tiny side-by-side KPI tiles. Expand/collapse lower-priority layers. Keep key warnings visible even when sections are collapsed. Respect safe areas and the existing bottom navigation. Avoid sticky controls that consume too much vertical space.

### Tablet and desktop

- Use a responsive two-column grid after the financial-position hero.
- Place Money Flow and Attention Centre side by side where widths allow.
- Goals and Recent Activity can occupy the next row.
- Maintain a sensible maximum content width and avoid stretching metric cards across ultrawide screens.
- Do not create a separate desktop information architecture; preserve the same concepts and labels.

## 6. Visual language and interaction direction

- Calm, premium and confident; restrained colour roles with one meaningful accent.
- Strong typographic hierarchy and tabular numerals for money.
- Subtle depth and borders; avoid excessive gradients, glass effects, heavy shadows and decorative icons.
- Use colour semantically and never rely on colour alone for positive/negative states.
- Consistent iconography and compact labels.
- Meaningful micro-interactions only: expand/collapse, chart selection, quick-add sheet, period changes and contextual navigation.
- Skeletons for loading; explicit empty, partial-data, stale-value, unavailable and error states.
- Balance masking should not remove semantic context from screen readers.
- Touch targets, focus visibility, keyboard operation and reduced-motion preferences are acceptance criteria.

## 7. Lending page experience recommendations

PR #175 is an initial functional workspace, not a finished visual design or full parity milestone. The next Lending UX pass should preserve the current functional model while making the page easier to scan and act on.

Recommended direction:
- **Overview:** one compact top summary with Lending Pool available balance, active borrower count, total principal outstanding and repayment activity. Do not surface accrued/pending/prepaid interest totals until the full legacy interest-position model is implemented and validated.
- **Two clear workspaces:** Borrowers and Pool. Keep the switch visible and preserve the user's last context if practical.
- **Borrower discovery:** prominent search, clear Active / Settled filters and a compact list/table that prioritises borrower, outstanding principal, rate, last repayment and next useful action. Do not bury filters at the bottom.
- **Borrower detail:** profile and loan terms, outstanding principal, repayment timeline, interest calculation explanation, linked account/Cash/Pool source and contextual Record repayment action.
- **Repayment flow:** guide principal and interest as separate fields; show the selected interest-month basis and resulting calculation before save; keep interest-only repayment possible; explain historical Cash include/exclude treatment without silently changing today's wallet.
- **Pool:** separate available balance from movement history; show funds in, principal lent, principal repaid, interest received and adjustments as distinct movements; reconciliation is a snapshot, not a movement.
- **Progressive disclosure:** show summary first, then borrower detail and technical/audit information on demand. Avoid a long overview that pushes the borrower list below the fold.
- **Safe actions:** destructive actions require explicit confirmation; strict over-lending/over-withdrawal protection remains visible and cannot be weakened for visual simplicity.

Do not implement these recommendations until PR #175 has passed user staging/iPhone acceptance and the remaining core parity gaps are classified and addressed. The design must not conceal those gaps or label the module complete.

## 8. Shared component/system requirements

Extend the existing system with documented variants and behaviour for:
- Page header and period selector.
- Financial position hero and metric rows.
- Insight/attention list item with severity and reason.
- Money-flow chart with accessible summary and source drill-down.
- Goal/budget progress component.
- Transaction row and compact timeline.
- Quick-add menu/sheet.
- Collapsible section with visible state and accessible name.
- Loading/empty/partial/stale/error states.
- Mobile bottom navigation and safe-area layout.

For each component document anatomy, variants, responsive behaviour, states, accessibility, data requirements and test cases. Prefer composable primitives over page-specific one-off CSS.

## 9. Design validation and acceptance

Before implementation:
- Review this blueprint against the actual staging UI on iPhone and desktop.
- Produce a low-fidelity mobile-first wireframe and a high-fidelity responsive prototype using synthetic data.
- Test the five dashboard questions in Section 1 with realistic scenarios, including empty and incomplete data.
- Confirm every displayed number can be traced to a supported source or documented formula.
- Verify that no summary double-counts transfers, Lending Pool funding, principal or linked interest.
- Test long INR amounts, zero/negative values, missing valuation dates, no goals, no upcoming payments and data-health warnings.
- Review accessibility, touch targets, scroll length, Home Screen shortcut viewport and performance.
- Keep existing financial calculations and linked-record safeguards unchanged.

Implementation gate:
- This document is design planning only.
- A separate, scoped implementation proposal must list files, data contracts, preserved features, new/improved behaviours, tests and rollback approach.
- Implement on an isolated staging branch with synthetic data only.
- Run exact-head typecheck, lint, unit tests and production build; verify deployment and user-test before merge.
- No production main, real financial data, Worker, D1, OAuth, Google Drive backup or Cloudflare configuration changes.

## 10. Research references

- Monarch, Getting Started / dashboard organisation: https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-with-Monarch
- Monarch product overview: https://www.monarch.com/
- Copilot, Dashboard Tab Overview: https://help.copilot.money/en/articles/6045480-dashboard-tab-overview
- Copilot FAQ / product scope: https://www.copilot.money/faq
- YNAB, Goal Tracking: https://www.ynab.com/features/goal-tracking
- YNAB, mobile spaces and navigation: https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg
- Revolut India, Analytics Dashboard: https://help.revolut.com/en-IN/help/accounts/budgeting-and-analytics/what-is-the-analytics-dashboard/
- Revolut India, Spending and Income Analytics: https://help.revolut.com/en-IN/help/accounts/budgeting-and-analytics/how-can-i-see-my-spending-and-income-analytics/
- Groww product reference: https://groww.in/


## 11. Programme progress recorded at this design milestone

This section records the concrete My Money Next progress already achieved by 24 December 2026. It separates completed foundations from work that remains in progress; it is not a claim that the migration or any module is complete.

### Completed and merged foundations

- **Product direction:** DEC-058 and PR #176 establish product-wide experience modernisation as the purpose of the migration, with preservation of financial behaviour and legacy feature parity.
- **Discovery and compatibility:** D1 source, schema and compatibility mapping is complete for the approved discovery scope (PRs #160–#162), including the Lending/Cash/reconciliation source audit.
- **Pure financial domain:** D2 money/date primitives, typed record contracts and pure validation are complete for the approved scope (PRs #163–#167). No persisted financial data was rewritten.
- **Account projection and balance safeguards:** D3 pure account posting projection and DEC-050 date-effective assessment are implemented (PRs #168–#170); the staging Transactions/Activity save flow and explicit insufficient-balance confirmation were integrated in PR #171 and tested by the user on staging. Today's actual balance remains distinct from future projections.
- **Lending/Pool projection:** DEC-057's approved pure D3 Lending and Pool projection was implemented in PR #174, including typed adapters, account/Pool movement projection, linked-income matching safeguards, date filtering and review-required handling for malformed or ambiguous source records.
- **Initial Lending workspace:** PR #175 adds the first staging-only Lending/Pool workspace integration, audit events and CSV exports. Its exact-head checks and preview deployment succeeded, but user staging/iPhone acceptance is still pending and the module is not complete.
- **Design direction and research:** DEC-058/PR #176 and this PR #177 establish the product-wide design approach and the first competitive UX research/Dashboard blueprint.

### Current state and remaining work

| Area | Progress | Still required |
|---|---|---|
| D1 discovery | Approved source/schema mapping completed | Revisit only where later implementation reveals a documented gap |
| D2 domain foundation | Approved pure money/date/record/validation scope complete | Broader integrations remain separately scoped |
| D3 account projection | Pure projection and DEC-050 assessment complete; staging transaction warning flow integrated | Broader posting integration remains separately authorised |
| Lending and Pool | Pure projection complete; initial staging workspace integrated in PR #175 | User acceptance, legacy interest-position parity, PDF statements, full Pool lifecycle, historical Cash/link safeguards and regression validation |
| Product design | DEC-058 approved; competitive research and Dashboard blueprint documented | Shared design-system specification, wireframes and high-fidelity Dashboard prototype |
| Dashboard | Current Next screen is a synthetic-data prototype | Validated visual design and a separately approved staging implementation |
| Production | Production `main` has remained unchanged throughout these staging milestones | No production cutover is part of this design milestone |

### Delivery controls retained

- Continue on isolated staging branches and use synthetic test data for new Next UI work.
- Keep production `main`, real financial data, Worker, D1, OAuth, Google Drive backup and Cloudflare configuration outside this UX work.
- Preserve DEC-036 feature-parity discipline: classify capabilities as Preserve, Improve, New, Change (explicit approval required) or Deferred (with reason).
- Reconcile the feature register, roadmap, backlog, decision log, implementation documentation and PR history for each implementation PR.
- Do not mark Lending/Pool or the overall migration complete while the listed parity and acceptance work remains open.


## Shared design-system foundation — 24 December 2026

The current starter system has been inspected and its reusable contract is documented in [DESIGN_SYSTEM_FOUNDATION.md](DESIGN_SYSTEM_FOUNDATION.md). This specification extends, rather than replaces, the existing semantic tokens and components. It remains design-only; no runtime system refinements have been implemented or authorised. The next design stage is the Dashboard mobile-first wireframe and responsive high-fidelity prototype mapped to the shared system. PR #175 has since merged as `c296bf345045bcfc4cd03354f6fe559dc382614c`; the user reports it works with issues, which remain unresolved and held for later triage.


## Shared design-system handoff update — 24 December 2026

The shared foundation specification was merged as PR #178. The follow-on staging implementation is now underway on `feat/shared-design-system-foundation`: semantic tokens and reusable presentational financial patterns are being added to the existing system, with a richer synthetic-data showcase and focused tests. These patterns are not yet integrated into the Dashboard. After exact-head CI, Pages preview and user device review, the next design deliverable remains the mobile-first Dashboard wireframe and responsive high-fidelity prototype. Every displayed value must remain synthetic until source/formula traceability is approved. See `DESIGN_SYSTEM_IMPLEMENTATION.md`.
