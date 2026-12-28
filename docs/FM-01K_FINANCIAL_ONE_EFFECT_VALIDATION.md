# FM-01K — financial one-economic-effect validation

**Status:** Pure diagnostic foundation; not wired to D1 writes or Worker routes.  
**Branch:** `fm01k-financial-one-effect-validation`  
**Data:** Synthetic fixtures only; all money comparisons are exact to paise.

## Purpose

The workspace record store keeps the current domain payloads as JSON. This validator adds financial invariants on top of the structural reference validator so a single real-world movement is not represented as two independent balance effects.

Implementation: `worker-next/src/workspace-financial-effects.js`; tests: `worker-next/src/workspace-financial-effects.test.js`.

## Covered invariants

- Transfers require two distinct existing accounts and one positive amount. A transfer cannot simultaneously claim a Lending repayment.
- Account/Cash-funded loan principal is represented by the loan record and must have a valid matching source account/payment mode. Lending Pool-funded loan principal belongs to the Pool and cannot also name an account.
- Repayment principal is represented by the repayment record. Account/Cash repayment interest requires exactly one linked Income transaction matching the repayment identity, amount, date, Cash treatment and receiving account.
- Lending Pool repayment principal and interest belong to the Pool. A linked descriptive/system record may exist, but it cannot also credit a bank or Cash account.
- Pool funding has a supported source mode; account-sourced funding requires a non-Cash account, and Cash-sourced funding must use the Cash Wallet if an account is linked.
- Pool adjustments require an explicit increase/decrease direction. The combined Pool opening, funding, lending, repayment and adjustment effects may not produce a negative balance.
- An investment contribution is a basis/holding-side link to one existing Investment transaction. The transaction must match its exact paise amount and date; one transaction cannot fund multiple contributions.
- Historical Cash treatment accepts only `include` or `exclude`. Unknown treatment is never guessed.
- Reconciliation snapshots, recurring occurrences and pending payment commitments are observations/reminders, not additional cash postings.

## Precision and failure behaviour

Amounts stored in legacy workspace records are rupees; investment contribution `amountPaise` is already minor units. The validator rejects non-finite, negative where prohibited, unsafe or more-than-two-decimal amounts rather than rounding them. It returns structured issues and never mutates records, generates transactions, writes balances or persists data.

## Important limits

This is a pure diagnostic only. It is not yet called by `updateWorkspaceRecord`, and it does not create a consistent D1 snapshot or lock related record revisions. It does not authenticate users, authorize writes, or provide atomicity.

A transaction without an explicit stable link to a loan or repayment cannot be reliably inferred to be a duplicate of a lending record. Such historical/unlinked records remain a reconciliation concern; this validator does not guess based on title, amount or date. Likewise, investment transaction pairing is validated only when an explicit contribution record exists. Historical Cash include/exclude projection remains a separate read-model concern.

The D1 write coordinator currently updates one record only. Before it can be used for financial writes, a future transaction service must load the complete workspace snapshot, run both structural and financial validators, ensure related collections cannot change between validation and commit, and atomically persist all affected records, audit and idempotency response.

## Verification

Run `npm test` from `worker-next` with Node >=22.13. Tests use deterministic synthetic records and cover transfer pairing, account/Cash and Pool loan/repayment separation, linked interest identity/amount/date, Pool funding source pairing, investment contribution matching, negative Pool balance and exact paise precision.

## Safety boundary

No HTTP route invokes this module. Worker remains fail-closed (HTTP 503), undeployed. No staging D1 migration was added or applied. No production, legacy, OAuth, Drive, backup, import or real financial data was touched.
