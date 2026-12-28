# FM-01E staging test workspace

## Purpose

Provide a repeatable, synthetic dataset for manual and automated Activity/Accounts/Lending parity checks. The fixture is not a backup, migration, or copy of any user's financial data.

## Enable the isolated workspace

Open a supported staging Pages preview with the query parameter `?testData=1`. The control appears in **More** only when both conditions are true:
- The hostname is `localhost`, `mymoney-staging.pages.dev` (including its branch previews), or `mymoney-next-staging.pages.dev` (including its branch previews).
- The URL contains the exact `testData=1` flag.

The normal workspace uses `mymoney-next:fm01e:workspace:v1`. Test mode uses the separate `mymoney-next:fm01e:test-workspace:v1` key. Loading or resetting the fixture cannot overwrite the normal staging workspace. Production hosts are not allowlisted.

## Controls

In **More → Test workspace**:
- **Load sample data** writes the deterministic fixture to the isolated test key.
- **Reset sample data** restores the exact baseline fixture after manual edits.
- Both actions require browser confirmation and display a result message.

The fixture is re-created from source with stable IDs and dates. It contains six accounts, 38 transaction records (income, expense, investment, transfer and legacy edge-case types), Cash Wallet adjustments, account reconciliation, three Lending loans (active, pool-funded and settled), nested repayments, linked interest, account- and Cash-funded Pool contributions, Pool opening/adjustment/reconciliation records, a nullable account opening date, null account links, an unknown historical transaction kind, and an intentionally unreferenced account.

## Manual scenario map

| Area | Fixture records | Expected checks |
|---|---|---|
| Account references | HDFC, Axis, Cash, Lending loans, nested repayments, Pool funds | Deletion is blocked for referenced accounts; unreferenced account is the allowed path |
| Transfers | `test-tx-transfer` | Source and destination are both referenced and both balance legs are represented |
| Historical compatibility | `test-acc-no-date`, `test-tx-null-link`, `test-tx-unknown-kind` | No guessed opening date/account link; unknown kind is retained, follows the legacy non-Income/non-Transfer outflow treatment, and is flagged for review |
| Cash | `test-cash-adjust-plus`, `test-cash-adjust-minus`, `test-tx-cash-unlinked`, `test-repay-2`, `test-tx-repayment-interest` | Link and include for the unlinked expense; Link only for the unlinked repayment and its linked interest; verify audit trail and no duplicate Income |
| Lending | `test-loan-active`, `test-loan-pool`, `test-loan-settled` | Borrowers opens with **All** selected so all three loans are visible; Active and Settled filters remain available. Repayment history is expanded per loan. |
| Lending Pool | `test-pool-fund-account`, `test-pool-fund-cash`, `test-pool-opening` | Open the separate **Lending Pool** tab inside Personal Lending to inspect funding, opening balance, adjustment and reconciliation. |

## Safety and limitations

- Synthetic data only; do not enter real personal financial data in this workspace.
- Test mode is an explicit, separate browser-storage namespace. Leaving the query flag returns to the normal staging workspace without deleting either namespace.
- The historical Cash Link only / Link and include / Leave unlinked workflow is implemented on draft PR #197 but is not yet merged or user-accepted. Complete Data Health findings, recurring lifecycle, broader export parity and linked Activity/account-detail events remain separate gaps.
- Reset is destructive to edits in the test namespace only; it does not touch normal staging or production data.
- The fixture is deterministic; do not use real names, phone numbers, account numbers, or personally identifying data.


**Dataset contents:** The fixture contains 38 deterministic transaction records across the full 2026 calendar year, including monthly salary credits, varied expense categories, investment contributions, transfers in both directions, cash spending and legacy edge cases. Activity and Accounts subscribe to workspace updates so a fixture load is reflected without relying on stale component state. The Activity list defaults to All dates; clear any search or filters if records appear missing. Accounts shows six account records. The account overview and date-effective reconciliation now use the unified Lending/Pool-aware projection; complete Lending principal event presentation in Activity and account-detail history remains an FM-01E parity gap.