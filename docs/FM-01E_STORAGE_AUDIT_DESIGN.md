# FM-01E — Browser persistence and audit foundation

**Status:** Design approved; implementation merged to `staging-next` via PR #150 and audit-history presentation/CSV export merged via PR #151. Latest merge commit: `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. User reported the preview passed; the matching merged staging deployment succeeded. Synthetic staging data only; no backend integration or production data.  

**Date:** 23 December 2026  
**Integration branch:** `staging-next`  
**Design branch:** `fm01e-storage-audit-foundation-2026-12-23`  
**Baseline:** `staging-next` commit `d716900588acf488de0a56913e442dc642957db7` (PR #148 merge)  
**Legacy reference:** `main` commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`  
**Scope:** Browser-local persistence for synthetic staging data and audit events for FM-01E records only. No backend integration.

## 1. Why this work is needed

The current FM-01E screens look and behave like a working account/transaction workspace, but their state is not durable:

- `frontend-next/src/transactions/store.ts` holds shared Accounts and Transactions in module-level arrays only.
- Cash adjustments and reconciliations are React component state in `TransactionsWorkspace.tsx`; they are lost when the component unmounts or the page reloads.
- Account and transaction changes update in-memory state only.
- No Next audit-event store exists.
- PR #148 added account details, physical-cash adjustments and reconciliation comparisons, but its PR description explicitly records the in-memory limitation.

This means a refresh can erase test changes and the current UI cannot yet provide reliable account/transaction history.

## 2. Legacy behaviour verified on `main`

The source was inspected at current `main` HEAD `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`, file `index.html`.

### 2.1 Persistence

- The legacy app uses a JSON database stored under a dedicated localStorage key.
- Its `load()` routine starts from a complete blank database shape, overlays saved data, and includes a compatibility conversion for the older `recurring` array into `recurringTemplates`.
- Its `save()` routine writes the full database snapshot before scheduling the existing Drive backup and refreshing the UI.
- Legacy testing mode uses a separate storage key and disables Google Drive API calls. This is a reference for separation, not permission to reuse its key, backup code or credentials in My Money Next.

### 2.2 Audit behaviour

- `recordAuditEvent` records an ID, ISO timestamp, action, entity type, entity ID, human-readable label, before snapshot, after snapshot and optional reason.
- The log retains the latest 250 events.
- The global audit history renders create/update/delete and physical-cash adjustment events, human-readable field changes, reason text and expandable technical before/after snapshots.
- CSV export includes all retained events with record context and changed fields; internal IDs and raw snapshots are not exported.
- Transaction create/update/delete, account create/update/delete, cash adjustments and account reconciliations create audit events.
- For changes that can fail to save, the legacy handlers remove the newly created audit event and restore the prior record state. Financial data and its audit event are treated as one logical save.

Relevant legacy functions include `load`, `save`, `recordAuditEvent`, `removeAuditEvent`, `renderAuditHistory`, `saveTransaction`, `saveAccount`, `saveAccountDetails`, `saveCashAdjustment`, `saveAccountReconciliation` and `deleteItem`.

## 3. Current Next implementation inventory

| Data / behaviour | Current implementation | Required next state |
|---|---|---|
| Accounts | Module-level shared array in `transactions/store.ts` | Persisted workspace collection |
| Transactions | Module-level shared array in `transactions/store.ts` | Persisted workspace collection |
| Cash adjustments | Component-local React state | Persisted workspace collection |
| Reconciliations | Component-local React state | Persisted workspace collection |
| Audit events | Not implemented | Append-only, persisted event collection |
| Reload / remount | Changes are lost | Restore the exact saved workspace |
| Storage failure | No handling | Do not report a successful save; retain previous committed state and show a clear error |
| Schema evolution | No envelope/version | Explicit schema version and non-destructive compatibility rules |

## 4. Proposed storage boundary

### 4.1 Storage target

Use browser localStorage on the dedicated My Money Next staging origin only:

- Stable staging origin verified: `https://staging-next.mymoney-next-staging.pages.dev`.
- The origin is separate from the existing production app at `https://ajay78.github.io/mymoney-app` and from the legacy Worker/Drive backup path.
- localStorage is origin-scoped. Do not use a deployment-hash URL for ongoing test data because each hash hostname is a different origin.
- Branch preview aliases are separate origins. For pre-merge persistence testing, use the stable feature-branch alias `https://fm01e-persistence-audit-impl.mymoney-next-staging.pages.dev` rather than a hash URL. The branch alias retains the same origin across deployments of this branch. It is intentionally separate from the `staging-next` alias; merging does not transfer browser-local data between origins.

### 4.2 Hard boundaries

- Synthetic/test data only. The Pages preview is public and Cloudflare Access is not enabled; it must not contain private financial information.
- No API calls, Worker, D1, production database, OAuth, Google Drive, production backup credentials or live integrations.
- Do not read, import, migrate, overwrite or delete the legacy app's localStorage key or existing records.
- Do not reuse the legacy app's storage key, backup session key, storage prefix or backup implementation.
- No Cloudflare settings or infrastructure changes are required or authorised by this design.
- Browser-local storage is not encrypted, not a cloud backup and not synchronised between devices. Clearing browser site data will remove it.

### 4.3 Versioned envelope

Persist the FM-01E workspace as one JSON envelope under a new namespaced key, for example:

```ts
type WorkspaceEnvelopeV1 = {
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  data: {
    accounts: Account[];
    transactions: Transaction[];
    cashAdjustments: CashAdjustment[];
    reconciliations: Reconciliation[];
    auditLog: AuditEvent[];
  };
};
```

Implemented key: `mymoney-next:fm01e:workspace:v1`. TypeScript envelope and record types are defined in `frontend-next/src/transactions/store.ts`. A single envelope keeps the ledger records and their audit events in one logical commit. Do not split related financial records and audit events across independent keys.

### 4.4 First-run and recovery rules

- Seed the existing synthetic sample accounts and transactions only when no workspace key exists.
- An intentionally empty saved array is valid user state; never replace it with sample records merely because its length is zero.
- Validate the envelope and each collection before accepting it.
- If stored JSON is malformed, unsupported or structurally invalid, do not silently replace it with sample data and do not overwrite the original value. Surface a recovery error and preserve the raw stored value for diagnosis/recovery.
- If storage is unavailable or a write fails (including quota/security errors), do not show the mutation as successfully saved. Keep the last committed workspace state and provide a clear error.
- A schema-version change requires an explicit, tested, non-destructive migration path. Never silently drop unknown fields or records.

## 5. Atomic mutation and audit model

Use one domain-level workspace mutation path. A mutation should:

1. Read the last committed workspace snapshot.
2. Build the proposed next snapshot without mutating the committed one.
3. Apply the record change and append its audit event to the same proposed snapshot.
4. Validate the complete next snapshot.
5. Serialize and write the envelope to the single staging-origin storage key.
6. Only after the write succeeds, publish the new snapshot to React subscribers.
7. If validation or storage fails, leave the committed snapshot unchanged and show an actionable error.

Audit events should preserve the legacy concepts:

- `id`, `timestamp`, `action` (`create`, `update`, `delete`), `entityType`, `entityId`, `label`, `before`, `after`, `reason`.
- Capture full record snapshots consistent with the legacy audit model, while avoiding unrelated data and secrets.
- Keep the latest 250 events, matching the legacy retention limit.
- Audit events are read-only history; they never affect account balances.
- Deletion stores the before snapshot and a null after snapshot.
- A failed persistence write must not leave either the record mutation or its audit event committed.

### Required event coverage

| Operation | Audit event |
|---|---|
| Account create / edit / delete | Yes |
| Transaction create / edit / delete | Yes |
| Cash adjustment create | Yes |
| Account reconciliation create | Yes |
| Rejected validation / cancelled form | No |
| Read-only detail view / filter change | No |

Do not fabricate audit events for old sample records. The initial sample dataset has no historical event trail.

## 6. UI and parity sequence

Implement in separate, reviewable slices:

1. **Persistence core:** versioned storage adapter and shared workspace store for accounts, transactions, adjustments and reconciliations. Add reload/remount and storage-failure tests.
2. **Audit capture:** atomic before/after events for the operations in Section 5, including rollback-on-failure behaviour.
3. **Audit presentation:** restore the legacy global audit-history experience in the appropriate Next destination, with readable change summaries, expandable before/after records, reason display and retained-event count. CSV export parity must be separately tested; do not expose raw snapshots or internal IDs in the export.
4. **Cross-module parity:** later connect real lending/recurring-linked records only when their actual domain models are implemented. Do not simulate them as ordinary transactions.

This design does not mark FM-01E complete. Any feature not implemented remains visible in the module parity register with a reason and revisit milestone.

## 7. Acceptance and regression checklist

### Persistence
- First visit seeds synthetic fixtures exactly once.
- Create, edit and delete account/transaction records; refresh and verify they remain exactly as saved.
- Create Cash adjustment and reconciliation; navigate away, return and refresh; verify both remain.
- Empty collections remain empty after refresh.
- Stable `staging-next` origin retains data between successful deployments.
- A different preview origin does not read the stable staging-origin data.
- Malformed JSON, unsupported schema, unavailable localStorage and quota/write failure do not silently reset or falsely confirm a save.
- No network request to Worker, D1, OAuth, Drive or production endpoints is introduced.

### Audit
- Verify create/update/delete snapshots and labels for accounts and transactions.
- Verify cash-adjustment reason, direction, amount and account context.
- Verify reconciliation records capture date, actual balance, app balance and difference without changing balances.
- Verify failed storage writes leave no committed record change or audit event.
- Verify newest-first display, 250-event retention and readable before/after summaries.
- Verify export excludes internal IDs and raw snapshots if CSV is included in the approved slice.

### Existing financial invariants
- Re-run all transaction, transfer, account, Cash Wallet, adjustment and reconciliation tests from PRs #143, #147 and #148.
- Transfers preserve combined balances.
- Cash adjustments affect only Cash Wallet balances and are not income/expense transactions.
- Reconciliation never mutates the ledger.
- No production or legacy app storage is read or changed.

## 8. Original design-time approval boundary (historical)

This section records the original design-time approval boundary. The design was subsequently implemented in staging through PRs #149–#151, as recorded in Section 12. It is not a current statement that implementation remains unauthorised.

The implementation must remain browser-local and synthetic-only on the dedicated stable staging origin. Any backend, Worker, D1, OAuth, Drive backup, real-data migration, Cloudflare configuration or production change requires separate explicit approval.


## 9. Implementation evidence — pre-merge snapshot (superseded by Section 12)

The implementation branch `fm01e-persistence-audit-implementation-2026-12-23` adds the versioned localStorage envelope and one atomic commit path for Accounts, Transactions, Cash adjustments and Reconciliations. It records create/update/delete before/after snapshots and retains the latest 250 events. The dedicated key is `mymoney-next:fm01e:workspace:v1`.

Tests cover reload/module reinitialisation, empty collections, malformed data preservation, failed-write rollback and retention. These tests are added but are not yet reported as passing; exact-head CI must establish that. GitHub Actions passed TypeScript, ESLint, unit tests and production build on code head `55ff33021c4da9bee3b76c20bea66d238d9f676a`; the exact-head Pages deployment succeeded. For pre-merge user testing, the stable branch alias is `https://fm01e-persistence-audit-impl.mymoney-next-staging.pages.dev`. It is a separate origin from `https://staging-next.mymoney-next-staging.pages.dev`; data is not shared between them. Manual refresh persistence and cross-origin isolation still require user validation.

Audit history UI, readable change summaries, expandable snapshots and CSV export are not part of this implementation slice. They remain a follow-up. The app must not imply that audit history is fully user-visible until that work is delivered.


## 10. Audit presentation implementation — pre-merge snapshot (superseded by Section 12)

The follow-up implementation branch `fm01e-audit-history-ui-2026-12-23` adds the audit presentation to the existing More → Data Health destination. It consumes the versioned workspace's retained audit events and provides newest-first event cards, readable field-level before/after values, reason text, expandable technical snapshots, a 30-event initial page with load-more, and CSV export of all retained events. Export rows contain event and record context plus changed fields; internal IDs and raw snapshots are excluded, and spreadsheet-formula-leading values are escaped. The event types in this slice are the four currently supported by the Next workspace: accounts, transactions, cash adjustments and reconciliations.

This does not implement the entire legacy Data Health module, audit rollback, linked lending/recurring event views, or cross-module audit capture. Those gaps remain visible in the FM-01E parity inventory. Automated tests are added; exact-head validation and user staging review are pending. Synthetic staging data only; no production or backend integration.


## 11. Audit CSV usability refinement — pre-merge snapshot (superseded by Section 12)

Two export formats are provided from the same retained audit-event source. Summary CSV emits one row per event and puts all changed fields into a readable event-summary cell. Detailed CSV emits one row per changed field and adds an Event ID shared by rows from the same event plus a Record reference shared across events for the same record. The references are generated only for the export, are stable within that file, and deliberately do not reveal internal IDs. Both exports retain display account context and spreadsheet-formula escaping. This is a presentation/export refinement only: it does not modify audit storage, event capture, financial records or balances.


## 12. Post-merge delivery checkpoint — 23 December 2026

- **PR #149** merged the design-only storage/audit architecture to `staging-next` (merge commit `790f0ddb1b3e76fba13b1e2849ee6c1875e0cf4c`).
- **PR #150** implemented the versioned localStorage envelope, persistence for Accounts/Transactions/Cash adjustments/Reconciliations, validation and malformed-data preservation, atomic record+audit writes, before/after snapshots and 250-event retention (merge commit `6cdf624c87974ca162aca4c4dd13222aacc92660`).
- **PR #151** added the read-only audit timeline, readable field changes, optional reasons, expandable snapshots, 30-event pagination, and Summary/Detailed CSV exports with event grouping and export-local record references (merge commit `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`).
- The user reported “Preview passed”; the exact merged staging deployment was independently verified successful.

This does not close full legacy Data Health or FM-01E parity. Audit rollback/restore, actual lending/recurring linked event coverage and other cross-module audit events remain open. Browser-local storage remains origin-scoped, unencrypted, unsynchronised and synthetic-only; it is not a production persistence or backup solution. Earlier sections describing PR #150/#151 as pending are pre-merge snapshots superseded by this checkpoint.
