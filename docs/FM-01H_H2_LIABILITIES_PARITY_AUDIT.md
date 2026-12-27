# FM-01H H2 — Loans & Liabilities parity inventory and implementation plan

**Date:** 27 December 2026  
**Legacy reference:** `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`  
**Next reference:** `staging-next` after FM-01H H1 merge `ccbfaa67586ecfff2464e3fc8965bed6b90649e0`  
**Status:** H2-01 domain and H2-02 persisted workspace/UI are merged and user-accepted on `staging-next` via PR #250; merged Pages deployment succeeded; H2 remains subject to broader FM-01H cross-surface parity. Staging-only, synthetic data.

## 1. Verified legacy capabilities

The legacy root `index.html` contains a manual liability tracker and payoff scenario calculator. H2 must preserve these capabilities rather than replacing them with a reduced loan summary.

| Capability | Legacy behaviour | H2 disposition |
|---|---|---|
| Liability records | Name, type (Home loan, Personal loan, Vehicle loan, Credit card, Other), outstanding amount, annual rate, EMI, entered remaining months, monthly extra and annual extra | Preserve |
| Baseline payoff estimate | Simulates monthly interest, then EMI; returns estimated months and interest; caps at 1,200 months | Preserve |
| Monthly prepayment scenario | Adds monthly extra to the regular EMI | Preserve |
| Annual prepayment scenario | Applies annual extra after the regular payment on simulated months 12, 24, 36, etc. | Preserve |
| Savings comparison | Shows estimated interest and months saved versus baseline | Preserve; label as scenario estimate |
| Manual balance update | Dated outstanding-balance observations; same-day entry replaces that date; earlier dates rejected | Preserve |
| Progress baseline | First balance update captures opening amount/date and the then-current rate/EMI/extra assumptions | Preserve |
| Progress variance | Compares observed reduction with a projected schedule from the baseline assumptions | Preserve; actual observation and estimate remain distinct |
| Recurring EMI association | Optional link to an existing Expense recurring template, with reciprocal `recurringTemplateId` / `liabilityId` | Preserve; improve atomic lifecycle |
| Upcoming EMI | Existing recurring Expense reminder appears in Payments/commitments views | Preserve; no duplicate reminder |

### Verified calculation order

Legacy `loanPayoffEstimate(principal, rate, emi, monthlyExtra, annualExtra)`:

1. Monthly interest = current balance × annual percentage rate / 1200.
2. Add interest to balance.
3. Pay EMI + monthly extra, capped at remaining balance.
4. On simulated months 12, 24, 36, etc., apply annual extra **after** the regular payment.
5. Stop at zero or 1,200 months.
6. If EMI is zero, or regular payment cannot cover monthly interest in a month without annual extra due, the result is not estimable.

H2 uses integer paise and a deterministic nearest-paise monthly interest calculation. This is a precision improvement, not a claim of bit-for-bit floating-point parity. The estimate is not a lender amortisation schedule.

### Verified linked-record gap

Legacy recurring-template deletion clears the liability-side reference. The generic liability deletion path does not reliably clear the recurring-template-side `liabilityId`. H2 must correct this: link, reassign and delete operations update both sides atomically; deleting either side clears only the reciprocal reference and never deletes the other record.

## 2. H2 placement and boundaries

- Keep the liability experience under **Wealth → Liabilities**. No new bottom tab and no additional More destination.
- Keep recurring reminders under **Payments & Recurring**.
- A recurring EMI association is reminder metadata only. It must not create a second reminder, a transaction, a payment or an automatic outstanding-balance reduction.
- Manual outstanding-balance snapshots are observations. They do not create Activity transactions or change bank/Cash balances.
- Loan planning and prepayment estimates do not move money.
- No lender API, automatic rate reset, fee model, principal/interest allocation, automatic EMI reconciliation or payment initiation.
- No production data, Worker, D1, OAuth, Drive, live backend or real-data migration.

## 3. Canonical H2 record and calculation contract

- Use stable liability IDs and the five legacy liability types.
- Store monetary values as safe integer paise in the domain; use explicit adapters at the existing rupee-number workspace boundary.
- Store annual rate as integer basis points (10.85% = 1085 bps).
- Preserve user-entered outstanding balance, EMI, remaining months, monthly extra and annual extra as independent inputs.
- Keep manual dated balance observations separate from calculated payoff estimates.
- Same-day balance observation replaces that date with a new auditable revision; reject a date earlier than the latest observation.
- Monthly interest is rounded to nearest paise before applying the payment.
- Apply EMI plus monthly extra first; apply annual extra afterwards on simulated month 12, 24, 36, etc.
- A non-amortising/invalid scenario is labelled not estimated; never fabricate a payoff date.
- A liability and an Expense recurring template have a one-to-one reciprocal relationship. Link/reassign/delete is atomic and leaves the reminder/loan itself intact when the opposite side is deleted.

## 4. Legacy parity inventory and test coverage

| Scenario | Required evidence |
|---|---|
| All five liability types | Record validation and rendering |
| Zero balance / zero rate | Deterministic valid estimate |
| Zero EMI | Not estimable unless zero balance |
| EMI below monthly interest | Not estimable |
| Monthly extra | Changes payoff and interest only in scenario projection |
| Annual extra | Applied after regular payment on months 12, 24, 36, etc. |
| Balance snapshots | First baseline, later updates, same-day replacement, earlier-date rejection, zero balance |
| Progress variance | Observed balance versus frozen baseline assumptions |
| Recurring link | Create, reassign, unlink, duplicate-link prevention, invalid template |
| Delete either side | Reciprocal pointer cleared; other record remains |
| Cross-surface semantics | No duplicate reminder, Activity transaction, bank/Cash posting or automatic liability reduction |
| Legacy compatibility | Older snapshots without liabilities load with an empty collection; no destructive migration |

## 5. Implementation sequence

- **H2-01 — domain and integrity foundation:** integer-paise payoff oracle, monthly/annual prepayment ordering, dated balance snapshots and pure one-to-one recurring-link lifecycle. Add deterministic unit tests.
- **H2-02 — persisted workspace and visible Liabilities UI:** non-destructive snapshot defaults, audited liability CRUD and balance observations, baseline capture, compact Wealth → Liabilities workspace. No extra tab.
- **H2-03 — recurring integration and synthetic regression:** connect to existing Payments & Recurring records without duplicating reminders/transactions; add synthetic liabilities and linked/unlinked EMI fixtures; cross-surface tests.
- **H2-04 — staging acceptance and closeout:** exact-head CI, isolated Pages deployment, iPhone/desktop review, docs/roadmap reconciliation and explicit merge approval.

Each implementation slice remains on `staging-next` through a PR. “Passed” is device acceptance only; “Merge” is separately required. Production release is not part of H2.

## 6. H2-02 implementation notes

- Liabilities persist in the existing version-1 workspace snapshot. Older snapshots without a `liabilities` collection normalize to an empty list; no destructive migration or storage-key change.
- Liability create/update/delete operations produce audit events. The Audit History view identifies liability records and formats annual rates as percentages.
- The first manually recorded balance observation captures the progress baseline and original payoff assumptions. Later observations remain separate; same-day updates replace that date, and dates earlier than the latest observation are rejected.
- The Wealth navigation destination now opens the Loans & Liabilities workspace. The bottom navigation and More list are unchanged.
- Synthetic test mode includes a sample home loan linked to one existing Expense EMI reminder and a separate unlinked personal loan. No payment transaction, reminder or account/Cash movement is created by liability operations.

## 7. Deferred or unchanged

- H3 consolidated Wealth is now active on PR #251 after H1/H2 source records landed. Its first batch reconciles bank/Cash projections, holdings, manual assets, Personal Lending principal and liabilities; unclassified Investment-account balances remain excluded and produce a partial/needs-review state.
- Credit-card minimum-payment formulas are not invented. The existing user-entered amount/rate remain visible; payoff estimates are shown only when assumptions produce a valid result.
- Lender-confirmed amortisation schedules, rate revision history, fees, daily interest, exact EMI principal/interest split, top-up/disbursement history and prepayment charges are outside the legacy parity scope.
- No change to Personal Lending simple monthly interest or Lending Pool rules.


## 8. H2 staging closeout — 27 December 2026

PR #250 (`feat(fm01h): deliver H2 Loans & Liabilities workspace`) was merged to `staging-next` as `1fd54ba6f78a7c803e18b76321244b18d54466d6`. Exact-head Actions run `52043883695` passed TypeScript, ESLint, all 388 tests, production build and lockfile artifact upload. The merged Pages deployment `78a66d78` succeeded at `https://78a66d78.mymoney-staging.pages.dev`; user iPhone acceptance was explicitly confirmed (“Passed”).

The delivered H2 slice includes H2-01 integer-paise payoff/date/link domain and H2-02 persisted liability records, audited CRUD, manual dated balance observations, frozen first-observation progress baseline, Wealth → Loans & Liabilities UI, and synthetic linked/unlinked EMI examples. The existing Expense recurring template is linked reciprocally; no second reminder, Activity transaction, account/Cash posting or automatic liability reduction is created. The first cross-surface link lifecycle and persistence regression coverage is included. Broader FM-01H integration/parity and full programme release remain open.
