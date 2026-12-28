# Module Legacy-Parity Inventory Template

> Copy this file for each My Money Next module and replace every prompt. This is a working acceptance record, not a substitute for inspecting the live legacy code. See DEC-036 and Section 14 of `docs/FRONTEND_MODERNIZATION_PLAN.md`.

## 1. Module identity and baseline

- Module ID / name:
- Legacy source branch: `main`
- Exact legacy source commit:
- Next implementation branch / PR:
- Next base branch:
- Next source commit inspected:
- Related module documents:
- Review date:

## 2. Discovery coverage

Record paths and the behaviours inspected. Do not mark a category reviewed from a screenshot or a single UI component alone.

| Area | Legacy path(s) / symbols | Behaviour and edge cases captured? | Notes / open questions |
|---|---|---|---|
| Navigation and entry points | | | |
| Forms, fields and selectors | | | |
| Validation and error states | | | |
| Create / update / delete handlers | | | |
| Calculations and rounding | | | |
| Dates, periods and historical records | | | |
| Settings and user preferences | | | |
| Search, filters and sorting | | | |
| Reports, exports and statements | | | |
| Audit / history / review actions | | | |
| Linked modules and cross-module effects | | | |
| Permissions, safeguards and confirmation flows | | | |
| Assets, logos and reference data | | | |
| Empty, loading, invalid and failure states | | | |
| Mobile, desktop and accessibility behaviour | | | |

## 3. Capability-level parity register

One row per user-visible capability or important domain behaviour. Split broad features into testable scenarios.

Allowed classifications:
- **Preserve** — same established workflow, meaning and financial effect.
- **Improve** — better presentation or implementation without changing established behaviour.
- **New** — additive capability not replacing legacy scope.
- **Change** — intentional behaviour/calculation/workflow/data change; requires explicit user approval and a Decision Log entry before implementation.
- **Deferred** — not delivered now; reason, impact and revisit milestone must be recorded. It remains an open parity item.

| ID | Legacy capability / scenario | Legacy behaviour and expected result | Classification | Next design / implementation | Test evidence | Status / deferral reason |
|---|---|---|---|---|---|---|
| MOD-001 | | | | | | |

## 4. Data and financial semantics

- Legacy record types and fields:
- New record types and fields:
- Field-by-field mapping:
- IDs and references preserved:
- Optional/missing/invalid legacy fields:
- Date boundaries and timezone assumptions:
- Currency precision and rounding:
- Derived values and calculation sources:
- Linked-record edit/delete effects:
- Duplicate-effect prevention:
- Audit/history implications:
- Import/export/backup compatibility (if in scope):
- Migration plan (or "none — mock-only"):
- Rollback plan:
- Explicit user approval reference for any real-data or irreversible change:

## 5. Improvement and new-capability proposals

| ID | Existing pain point / user value | Proposed UI/UX or additive capability | Does behaviour change? | Backlog / decision reference | Priority |
|---|---|---|---|---|---|
| | | | | | |

Keep visual/interaction improvements distinct from changes to calculations, workflow meaning or data semantics. Optional ideas belong in `docs/ENHANCEMENT_BACKLOG.md`.

## 6. Validation matrix

| Scenario ID | Legacy input/state | Expected legacy result | Next result | Automated test / manual evidence | Pass / fail |
|---|---|---|---|---|---|
| | | | | | |

Include normal, empty, invalid, boundary, historical, legacy-record, linked-module, edit/delete, rollback and failure cases as applicable. Verify balances and reports across all affected screens, not only the module under development.

## 7. Staging and release evidence

- Exact PR head SHA:
- Exact staging deployment URL:
- Deployment commit verified:
- Automated checks:
- iPhone Safari:
- iOS Home Screen shortcut:
- Narrow viewport / desktop:
- User staging acceptance:
- Known defects / limitations:
- Documentation reconciled:
- Explicit approval to merge this PR:
- Actual merge commit (only after merge):
- Post-merge deployment / regression evidence:

## 8. Module exit review

- [ ] Every relevant legacy workflow and domain behaviour has been inspected.
- [ ] Every discovered capability has a classification.
- [ ] No existing capability has been silently omitted or simplified.
- [ ] All Preserve and Improve items in agreed scope are implemented and tested.
- [ ] Every Change item has explicit approval and a Decision Log reference.
- [ ] Every Deferred item has a reason and revisit milestone, and the user accepts the remaining scope.
- [ ] New capabilities are additive and separately tracked.
- [ ] Data compatibility and financial invariants are verified.
- [ ] Cross-module regressions pass.
- [ ] Exact staging preview is reviewed by the user.
- [ ] Documentation is reconciled before merge approval.
- [ ] Post-merge verification is recorded before marking the feature Completed.

**Outstanding items / next permitted action:**
