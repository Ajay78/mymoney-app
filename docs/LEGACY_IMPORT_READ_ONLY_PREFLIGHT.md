# Read-only legacy import preflight

The Settings legacy-backup dry run now optionally compares a valid mapped candidate with a fresh authenticated owner-workspace snapshot.

## Privacy and side effects

- The selected JSON file is read with the browser File API and processed in memory. Its contents are not uploaded, persisted, or sent to the Worker.
- The live comparison makes authenticated **read-only** workspace snapshot requests. It does not call the workspace mutation endpoint.
- The preflight reports exact inserts, updates, deletes, settings changes, total atomic changes, and UTF-8 serialized mutation request size using the same builders and limits as the existing importer.
- The live read is blocked unless sync is fully `synced`, the owner workspace is verified, no connect/drain is running, no exclusive-operation barrier is held, and no encrypted offline queue exists. Those barriers and queue state are checked again after the fresh read.
- Any mapper error, unverified source fingerprint, pending offline write, in-flight mutation, missing workspace revision, more than 100 changes, or request larger than 256 KiB blocks eligibility.
- Requests over the 100-change limit are never chunked; request bytes are not calculated for an over-limit change set.
- This is an informational preflight only. It does not create a checkpoint, change local or remote records, clear recovery journals, or enable import submission. `importEligible` remains hard-coded false.

## Verification

Unit coverage for the exact preflight builder remains in `legacy-import-preflight.test.ts`, including exact small-request sizing, settings changes, 100-change ceiling, 256-KiB ceiling, source fingerprint, pending queue, in-flight mutation, stale revision and duplicate identity checks. App/Worker CI must pass on the exact PR head before this UI is deployed to staging.

## Staging boundary

The feature is intended only to inspect the isolated `staging-next` workspace. It does not authorize production access or any personal-data import. Production and legacy origins, credentials, databases and data remain out of scope.

## Diagnostic identifiers for financial projection blockers

The staging dry-run displays the exact source transaction ID and its linked loan/repayment IDs when linked Income is suppressed. The diagnostic lists which fields fail the projection rules (transaction kind, amount, date, Cash treatment, repayment mode, receiving account, destination account or balance-affecting flag). Missing Account/Cash loan destinations identify the loan ID. These diagnostics are explanatory only: they do not repair links, infer an account, or change any source or workspace record.

Synthetic unit tests cover the identifiers and mismatch-field reporting. The selected personal backup is never included in fixtures, commits, CI output or logs.
