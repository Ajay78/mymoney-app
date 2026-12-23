# Cross-cutting navigation shell — My Money Next

**Status:** Merged to `staging-next`; user-tested on iPhone  
**Date opened:** 23 December 2026  
**Implementation PR:** [#139](https://github.com/Ajay78/mymoney-app/pull/139)  
**Merge commit:** `5fcf12800c425e70ef0501ec34836738f202de33`

> **Tracking clarification:** This document retains the original FM-01F filename for historical traceability. The navigation shell is cross-cutting foundation work, not canonical module FM-01F. The approved sequence remains FM-01E Transactions & Accounts followed by FM-01F Budgets, Goals & Recurring. See DEC-034.

## Purpose

Make every existing product area reachable in My Money Next before migrating the individual modules. Use the current `main` app as the product/navigation source of truth; do not invent a different information architecture or imply that unfinished modules are complete.

## Source-of-truth navigation inspected on `main`

The legacy app uses a four-destination mobile bottom navigation: **Home, Activity, Accounts, More**. When a user opens a tool from More, a contextual fifth tab appears for that selected tool. More remains the final primary destination. The More hub currently exposes:

1. Investments
2. Personal Lending
3. Payments & Recurring
4. Reports
5. Budgets
6. Savings Goals
7. Calendar
8. Wealth
9. Data Health
10. Settings & Backups

The legacy implementation uses `showPage()` and `openMorePage()` to keep the selected tool available in the contextual tab. This behaviour is the reference; labels, destinations and the order above should not drift without an explicit product decision.

## Agreed implementation scope

- Keep Home (the new Dashboard), Activity, Accounts and More as the four permanent mobile destinations.
- Add the contextual fifth mobile tab only while a More module is open; show its current module label/icon and active state.
- Keep More as the last primary tab.
- Provide a responsive desktop workspace navigation using the same primary destinations.
- Make all ten More destinations reachable through a clear More hub.
- Provide honest, clearly labelled mock-only module landing states for sections not yet migrated. Activity and Accounts may use synthetic preview content; no unfinished module may imply production-ready calculations or data.
- Preserve the existing Dashboard as Home and do not alter its sample financial calculations or interactions.
- Use accessible buttons, navigation landmarks, active-state semantics and visible keyboard focus.
- Keep the React app entirely mock-only.

## Non-goals and safety boundaries

- No production `main` edits, legacy root `index.html` changes or cutover.
- No backend/API, Worker, D1, OAuth, Google Drive, production credentials, real financial data or persistent storage.
- No financial calculations, migrations, record writes or backup changes.
- No merge to `main`, production deployment or Cloudflare configuration changes.
- This shell makes destinations reachable; it does not mark those modules implemented.

## Acceptance criteria

1. Mobile shows Home, Activity, Accounts and More in that order.
2. More is always the final primary destination.
3. Opening a More item displays that module and a contextual fifth tab; returning to More restores the hub.
4. The contextual tab is absent on Home, Activity, Accounts and the More hub itself.
5. All ten More destinations are visible and reachable from More.
6. Desktop navigation reaches the same primary destinations and More modules.
7. Dashboard period switching, totals, chart/category reconciliation and Financial Health behaviour remain unchanged.
8. Navigation is keyboard-operable and exposes meaningful accessible names/current state.
9. Layout remains usable on iPhone-sized widths without horizontal overflow or tab-label collisions.
10. Tests, typecheck, lint and production build pass; a Pages Preview must be tied to the exact PR head before user testing.
11. All data remains synthetic; no network, storage or backend integration is introduced.

## Validation status

- Automated navigation tests cover primary destinations, More hub, contextual module tab and return path.
- TypeScript, ESLint, unit tests and production build passed for the exact PR head.
- Matching Cloudflare Pages Preview deployed successfully for the exact PR head.
- User tested the preview on iPhone and confirmed it was working.
- Desktop/320px and separate Home Screen shortcut checks remain unconfirmed.

## Implementation files

- `frontend-next/src/App.tsx`
- `frontend-next/src/styles.css`
- `frontend-next/src/App.test.tsx`

Update this document after staging validation and final diff review. Do not mark FM-01F complete until its acceptance evidence is recorded.
