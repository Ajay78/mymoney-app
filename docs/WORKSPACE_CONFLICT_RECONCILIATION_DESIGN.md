# Workspace conflict reconciliation — design

**Status:** Approved direction; implementation in progress  
**Scope:** My Money Next secure workspace sync only  
**Branch:** `feature/granular-sync-conflict-resolution`  
**Safety:** This work must never mutate either source snapshot while the comparison is open.

## 1. User outcome

When device and server workspaces differ, show a readable comparison and let the user retain changes from both sides. The user must not be forced to select an entire device or server workspace.

## 2. Comparison model

- Keep immutable, recoverable snapshots of the device copy and server copy before review.
- Where an encrypted offline queue supplies a common base revision, perform a three-way comparison: base, device, and server.
- Where first-sync hydration has no common base, explicitly label the comparison as a two-way comparison. Do not claim which side is newer or infer a common ancestor.
- Automatically retain records changed on only one side and identical changes made on both sides.
- Present overlapping changes as review items, grouped by collection and human-readable record label.
- For records present on both sides, show changed top-level fields side by side with local/server values and a clear selected value. Support per-field selection where safe.
- Treat add-versus-delete, edit-versus-delete, and conflicting additions as explicit record-level decisions. Never silently resurrect or discard a record.
- Keep audit history separate from financial-record conflict detection; preserve both histories or apply a documented deterministic union without duplicating events.

## 3. Resolution controls

- Default no choice for genuinely conflicting values; require an explicit choice.
- Offer “Keep device”, “Keep server”, and “Choose field by field” at the record level.
- Allow “Use all non-conflicting changes from both sides” as the automatic baseline, not as a global side preference.
- Provide a final review summary: records kept from device, records kept from server, automatically combined records, and unresolved conflicts.
- Disable Apply until every conflict has a valid resolution.
- Apply the completed result as one validated workspace snapshot. Preserve the original snapshots and export/recovery path.
- Do not clear the encrypted queue or release the sync write gate until the resolved workspace has been persisted and a fresh server read-back verifies the result.

## 4. Financial integrity constraints

- Preserve record IDs and linked-record relationships.
- Validate the merged workspace using the existing workspace/domain validators before applying it.
- Detect duplicate IDs, broken account/transaction references, lending repayment/interest linkage inconsistencies, and invalid collection shapes.
- Do not merge nested financial ledgers or repayment arrays by position. Match nested records by stable IDs; otherwise require a whole-field or whole-record choice.
- Preserve deletion intent and distinguish a deletion from a missing/unknown record.
- Do not split an atomic server mutation or bypass revision/idempotency checks.
- Any ambiguous outcome leaves both snapshots recoverable and sync paused.

## 5. UI requirements

- Settings > Financial workspace sync contains a “Review differences” action when status is conflict.
- Comparison is grouped by Accounts, Transactions, Cash, Lending, Budgets & Goals, Investments, Assets & Liabilities, and Workspace settings.
- Each row shows a human-readable record title, changed fields, and Local / Server values; avoid exposing raw JSON or internal IDs as the primary label.
- Provide expand/collapse for long collections and a visible unresolved count.
- On iPhone Safari, controls must fit the viewport, dialogs must scroll, and primary actions must remain reachable without horizontal scrolling.
- Include a concise warning that the comparison is a snapshot and neither side is overwritten until Apply.

## 6. Required automated scenarios

1. Disjoint device/server record edits are combined automatically.
2. Independent field edits on the same record are combined.
3. Conflicting edits to the same field require a choice.
4. A device-only addition and server-only addition are both retained.
5. Identical concurrent changes are not reported as conflicts.
6. Delete-versus-edit requires an explicit record-level choice.
7. Delete-versus-unchanged preserves the deletion.
8. Nested linked records are matched by stable IDs, not array position.
9. Invalid cross-record combinations fail validation and leave both snapshots intact.
10. A failed write/read-back leaves sync paused and the encrypted queue/archive intact.
11. Reload during review restores the pending review safely or returns to a safe, recoverable conflict state.
12. Audit-only differences do not create financial record conflicts.
13. Two-way first-sync comparison is labelled as lacking a common base and never infers recency.
14. No conflict resolution applies until the user confirms the final summary.

## 7. Rollout and release gates

- Implement on the feature branch; do not edit production or staging data.
- Add unit tests for comparison, field choices, deletion semantics, and financial validation.
- Run TypeScript, ESLint, full unit tests, and production build.
- Merge latest `main` into `staging-next` using the established workflow before staging acceptance. Resolve the existing #343 branch conflict without force-pushing or discarding either branch.
- Deploy and test only on the dedicated `mymoney-next-staging` Pages project using synthetic data.
- Complete iPhone Safari acceptance and documentation review before requesting merge approval.
- Do not mark the enhancement complete until post-merge deployment and behaviour verification.


## Current status — 29 December 2026

The implementation described by this design was delivered through PR #346, with the runtime correction in PR #347; both are merged to `main`. The earlier rollout steps above are historical implementation guidance and are not a request to resume development. The user has instructed that sync development be paused because it is nearly complete and working as expected. Do not undertake further sync feature work, protocol changes or refactoring unless a confirmed defect or data-safety issue requires it.

The current implementation should remain the baseline. Deployment success does not by itself prove every device-level conflict-choice persistence, retry and server read-back scenario; record any such runtime acceptance evidence separately. This design document is retained as the historical technical specification and rationale.
