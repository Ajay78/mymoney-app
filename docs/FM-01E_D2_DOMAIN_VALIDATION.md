# FM-01E D2 — Pure domain record validation

**Status:** Merged to `staging-next` via PR #165; included in D2 closeout review. Exact-head CI and Pages preview evidence are recorded in the PR History Audit and [D2 closeout](FM-01E_D2_CLOSEOUT.md).  
**Decision:** DEC-053  
**Depends on:** PR #163 money/date primitives and PR #164 typed record contracts.  
**Scope:** Pure structural validation for typed Account, Transaction, Cash Adjustment and Reconciliation records.

## Contract

- Validators are deterministic, side-effect-free and do not mutate their input.
- A hard error means the typed record is not structurally valid for the supported FM-01E shape.
- A warning preserves a record that may be historical, unsupported or incomplete; it must not be silently deleted, assigned a guessed reference or reclassified.
- The adapters' field-level conversion issues remain available separately. Validation does not overwrite or repair raw legacy source values.
- The current known transaction kinds are Income, Expense, Investment and Transfer. Unknown kinds produce a warning and remain unchanged.
- Historical transactions without an account link produce a warning, not a hard failure. D1 established that old unlinked Cash entries must remain recoverable.
- Transfers require source and destination account IDs and distinct IDs.
- Transaction and Cash Adjustment amounts must be positive minor-unit values; transaction effective dates are required.
- Cash Adjustments require an account ID, valid date, increase/decrease direction, positive amount and reason.
- Reconciliation requires its snapshot fields, but the stored difference is not recomputed: reconciliation remains an observation, not a posting.

## Deliberate limits

These pure validators do not have workspace context. They do not check whether an account exists, whether a Cash adjustment targets a Cash account, account opening-date eligibility, future-date restrictions, same-day ordering, date-effective balances, DEC-050 warning/confirmation, Lending Pool limits, linked-record atomicity or duplicate IDs across collections. Those checks belong to later workspace-aware domain commands and their separately approved implementation stage.

No balance projection, financial posting, workspace/store integration, UI behaviour, schema/persistence change, import/export workflow, sample-data mutation, real-data migration, backend/Worker/D1/OAuth/Drive integration, Cloudflare configuration or production change is included. Account-posting projection is D3 and remains separately gated.

## Tests

Seven focused tests cover optional blank account opening dates, positive amount/valid date enforcement, distinct transfer accounts, historical unlinked transaction warnings, preservation of unknown transaction kinds, Cash Adjustment shape, and non-mutating Reconciliation snapshot validation.
